import type { FoodLogEntry } from "../types";
import HealthScoreBadge from "./HealthScoreBadge";

interface Props {
  entry: FoodLogEntry;
  onRemove: (id: string) => void;
}

export default function FoodCard({ entry, onRemove }: Props) {
  const time = new Date(entry.loggedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex items-center gap-3 bg-white rounded-xl p-3 shadow-sm">
      {entry.imageDataUrl && (
        <img
          src={entry.imageDataUrl}
          alt={entry.name}
          className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
        />
      )}
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-gray-800 truncate">{entry.name}</div>
        <div className="text-xs text-gray-400">{time}</div>
      </div>
      <HealthScoreBadge score={entry.healthScore} size="sm" />
      <button
        onClick={() => onRemove(entry.id)}
        className="text-gray-300 hover:text-red-400 text-lg ml-1"
      >
        ×
      </button>
    </div>
  );
}
