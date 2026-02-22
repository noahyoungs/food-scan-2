import { useState, useEffect, useCallback } from "react";
import {
  getTodaysFoodLog,
  removeFromFoodLog,
  getBadFoods,
  getPreferredFoods,
  getDailySummary,
  setDailySummary,
} from "../lib/storage";
import { fetchSummary } from "../lib/api";
import type { FoodLogEntry, DailySummary } from "../types";
import FoodCard from "../components/FoodCard";

export default function LogScreen() {
  const [foods, setFoods] = useState<FoodLogEntry[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const loadFoods = useCallback(() => {
    const todayFoods = getTodaysFoodLog();
    setFoods(todayFoods);
    return todayFoods;
  }, []);

  const generateSummary = useCallback(async (todayFoods: FoodLogEntry[]) => {
    if (todayFoods.length === 0) {
      setSummary(null);
      return;
    }

    // Check cached summary
    const today = new Date().toISOString().slice(0, 10);
    const cached = getDailySummary();
    if (cached && cached.date === today && cached.foodCount === todayFoods.length) {
      setSummary(cached.summary);
      return;
    }

    setLoadingSummary(true);
    try {
      const badFoods = getBadFoods();
      const preferredFoods = getPreferredFoods();
      const result = await fetchSummary(
        todayFoods.map((f) => ({
          name: f.name,
          healthScore: f.healthScore,
          ingredients: f.ingredients,
        })),
        badFoods,
        preferredFoods
      );
      setSummary(result.summary);
      setDailySummary({ date: today, summary: result.summary, foodCount: todayFoods.length } as DailySummary);
    } catch {
      setSummary("Unable to generate summary.");
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  useEffect(() => {
    const todayFoods = loadFoods();
    generateSummary(todayFoods);
  }, [loadFoods, generateSummary]);

  function handleRemove(id: string) {
    removeFromFoodLog(id);
    const updated = loadFoods();
    generateSummary(updated);
  }

  return (
    <div className="flex flex-col gap-4 p-6 pb-24">
      <h1 className="text-2xl font-bold text-gray-800">Today's Food Log</h1>

      {(summary || loadingSummary) && (
        <div className="bg-green-50 rounded-xl p-4">
          <h2 className="font-semibold text-green-700 text-sm mb-1">Daily Summary</h2>
          {loadingSummary ? (
            <p className="text-sm text-green-600 animate-pulse">Generating summary...</p>
          ) : (
            <p className="text-sm text-green-800">{summary}</p>
          )}
        </div>
      )}

      {foods.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 text-gray-400">
          <span className="text-4xl mb-2">🍽️</span>
          <p>No foods logged today</p>
          <p className="text-xs">Scan something to get started</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {foods.map((entry) => (
            <FoodCard key={entry.id} entry={entry} onRemove={handleRemove} />
          ))}
        </div>
      )}
    </div>
  );
}
