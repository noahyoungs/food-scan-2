interface Props {
  score: number;
  size?: "sm" | "lg";
}

export default function HealthScoreBadge({ score, size = "lg" }: Props) {
  const color =
    score >= 70 ? "bg-green-500" : score >= 40 ? "bg-orange-500" : "bg-red-500";
  const textColor =
    score >= 70 ? "text-green-500" : score >= 40 ? "text-orange-500" : "text-red-500";
  const dim = size === "lg" ? "w-24 h-24" : "w-10 h-10";
  const textSize = size === "lg" ? "text-3xl" : "text-sm";
  const labelSize = size === "lg" ? "text-sm" : "text-[10px]";

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`${dim} rounded-full ${color} flex items-center justify-center text-white font-bold ${textSize}`}
      >
        {score}
      </div>
      {size === "lg" && (
        <span className={`${labelSize} ${textColor} font-medium`}>Health Score</span>
      )}
    </div>
  );
}
