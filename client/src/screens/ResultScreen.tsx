import { useLocation, useNavigate } from "react-router-dom";
import type { ScanResult } from "../types";
import { addToFoodLog } from "../lib/storage";
import HealthScoreBadge from "../components/HealthScoreBadge";

export default function ResultScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const scanResult = (location.state as { scanResult: ScanResult } | null)?.scanResult;

  if (!scanResult) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-gray-400">No scan result found</p>
        <button onClick={() => navigate("/")} className="text-green-500 font-medium">
          Go scan something
        </button>
      </div>
    );
  }

  function handleLog() {
    addToFoodLog({ ...scanResult!, loggedAt: new Date().toISOString() });
    navigate("/log");
  }

  const flagColor = {
    good: "text-green-600 bg-green-50",
    neutral: "text-gray-600 bg-gray-50",
    bad: "text-red-600 bg-red-50",
  };

  return (
    <div className="flex flex-col gap-5 p-6 pb-24">
      <button onClick={() => navigate(-1)} className="text-green-500 text-sm self-start">
        &larr; Back
      </button>

      <div className="flex flex-col items-center gap-3">
        {scanResult.imageDataUrl && (
          <img
            src={scanResult.imageDataUrl}
            alt={scanResult.name}
            className="w-32 h-32 rounded-2xl object-cover shadow-md"
          />
        )}
        <h1 className="text-xl font-bold text-gray-800">{scanResult.name}</h1>
        <p className="text-sm text-gray-500 text-center">{scanResult.description}</p>
        <HealthScoreBadge score={scanResult.healthScore} />
      </div>

      <div>
        <h2 className="font-semibold text-gray-700 mb-2">Ingredients</h2>
        <div className="flex flex-col gap-2">
          {scanResult.ingredientDetails.map((ing, i) => (
            <div
              key={i}
              className={`rounded-xl px-4 py-2 ${flagColor[ing.flag]}`}
            >
              <div className="font-medium">{ing.name}</div>
              <div className="text-xs opacity-75">{ing.note}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3 mt-2">
        <button
          onClick={() => navigate("/")}
          className="flex-1 py-3 rounded-xl border border-gray-300 text-gray-600 font-medium"
        >
          Dismiss
        </button>
        <button
          onClick={handleLog}
          className="flex-1 py-3 rounded-xl bg-green-500 text-white font-semibold"
        >
          Log as Eaten
        </button>
      </div>
    </div>
  );
}
