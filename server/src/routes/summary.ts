import { Router } from "express";
import { openai } from "../lib/openai.js";

export const summaryRouter = Router();

summaryRouter.post("/", async (req, res) => {
  try {
    const { eatenFoods, badFoods, preferredFoods } = req.body as {
      eatenFoods: { name: string; healthScore: number; ingredients: string[] }[];
      badFoods: string[];
      preferredFoods: string[];
    };

    if (eatenFoods.length === 0) {
      res.json({ summary: "No foods logged yet today. Scan something to get started!" });
      return;
    }

    const foodList = eatenFoods.map(f => `- ${f.name} (score: ${f.healthScore}/100)`).join("\n");
    const avoidList = badFoods.length > 0 ? `Foods to avoid: ${badFoods.join(", ")}` : "";
    const preferList = preferredFoods.length > 0 ? `Preferred foods: ${preferredFoods.join(", ")}` : "";

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a concise dietary summary assistant. Give a brief daily eating summary in about 300 characters. Mention what was good, what was concerning, and suggest what to eat next. Be encouraging but honest.",
        },
        {
          role: "user",
          content: `Today's foods:\n${foodList}\n\n${avoidList}\n${preferList}\n\nGive a brief daily summary.`,
        },
      ],
      max_tokens: 200,
    });

    const summary = response.choices[0]?.message?.content || "Unable to generate summary.";
    res.json({ summary });
  } catch (err: any) {
    console.error("Summary error:", err);
    res.status(500).json({ error: err.message || "Summary failed" });
  }
});
