export interface ScanResult {
  id: string;
  name: string;
  description: string;
  healthScore: number;
  ingredients: string[];
  ingredientDetails: {
    name: string;
    note: string;
    flag: "good" | "neutral" | "bad";
  }[];
  imageDataUrl: string;
  scannedAt: string;
}

export interface FoodLogEntry extends ScanResult {
  loggedAt: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface DailySummary {
  date: string;
  summary: string;
  foodCount: number;
}
