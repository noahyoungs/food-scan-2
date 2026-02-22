import type { FoodLogEntry, ChatMessage, DailySummary } from "../types";

function getJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setJSON<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Bad Foods
export function getBadFoods(): string[] {
  return getJSON("badFoods", []);
}

export function setBadFoods(foods: string[]) {
  setJSON("badFoods", foods);
}

// Preferred Foods
export function getPreferredFoods(): string[] {
  return getJSON("preferredFoods", []);
}

export function setPreferredFoods(foods: string[]) {
  setJSON("preferredFoods", foods);
}

// Chat History
export function getChatHistory(): ChatMessage[] {
  return getJSON("chatHistory", []);
}

export function setChatHistory(messages: ChatMessage[]) {
  setJSON("chatHistory", messages);
}

// Food Log
export function getFoodLog(): FoodLogEntry[] {
  return getJSON("foodLog", []);
}

export function getTodaysFoodLog(): FoodLogEntry[] {
  const today = new Date().toISOString().slice(0, 10);
  return getFoodLog().filter((e) => e.loggedAt.slice(0, 10) === today);
}

export function addToFoodLog(entry: FoodLogEntry) {
  const log = getFoodLog();
  log.push(entry);
  setJSON("foodLog", log);
}

export function removeFromFoodLog(id: string) {
  const log = getFoodLog().filter((e) => e.id !== id);
  setJSON("foodLog", log);
}

// Daily Summary
export function getDailySummary(): DailySummary | null {
  return getJSON<DailySummary | null>("dailySummary", null);
}

export function setDailySummary(summary: DailySummary) {
  setJSON("dailySummary", summary);
}
