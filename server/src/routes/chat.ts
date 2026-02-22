import { Router } from "express";
import { openai } from "../lib/openai.js";

export const chatRouter = Router();

const SET_BAD_FOODS_TOOL = {
  type: "function" as const,
  function: {
    name: "set_bad_foods",
    description: "Set the complete list of foods/ingredients the user wants to avoid. This replaces the entire avoidance list each time it is called.",
    parameters: {
      type: "object",
      properties: {
        badFoods: {
          type: "array",
          items: { type: "string" },
          description: "The complete list of foods or ingredients to avoid",
        },
      },
      required: ["badFoods"],
    },
  },
};

const SET_PREFERRED_FOODS_TOOL = {
  type: "function" as const,
  function: {
    name: "set_preferred_foods",
    description: "Set the complete list of foods/ingredients the user prefers or wants to eat more of. This replaces the entire preferred list each time it is called.",
    parameters: {
      type: "object",
      properties: {
        preferredFoods: {
          type: "array",
          items: { type: "string" },
          description: "The complete list of preferred foods or ingredients",
        },
      },
      required: ["preferredFoods"],
    },
  },
};

chatRouter.post("/", async (req, res) => {
  try {
    const { messages, badFoods, preferredFoods } = req.body as {
      messages: { role: string; content: string }[];
      badFoods: string[];
      preferredFoods: string[];
    };

    const systemMessage = {
      role: "system" as const,
      content: `You are a friendly dietary preferences assistant for a food scanning app. Help users manage two lists: an AVOID list and a PREFER list. Both lists can contain foods (e.g. "salmon", "broccoli"), ingredients (e.g. "high-fructose corn syrup"), nutrients (e.g. "vitamin D", "omega-3"), or entire categories (e.g. "dairy", "processed meats").

Current AVOID list: ${badFoods.length > 0 ? badFoods.join(", ") : "none yet"}.
Current PREFER list: ${preferredFoods.length > 0 ? preferredFoods.join(", ") : "none yet"}.

IMPORTANT: Whenever the user expresses wanting, liking, needing more of, or preferring ANY food, ingredient, or nutrient, you MUST call set_preferred_foods to add it. For example "I want more vitamin D" or "I like protein" or "more fiber please" should all trigger adding to the prefer list. Similarly, any mention of avoiding, disliking, being allergic to, or wanting less of something MUST trigger set_bad_foods.

You can call both tools in a single response if needed. Always include ALL existing items plus new ones in each tool call, since each tool replaces the entire list. If the user wants to remove items, call the tool with the list excluding those items.

Keep responses concise and friendly.`,
    };

    const tools = [SET_BAD_FOODS_TOOL, SET_PREFERRED_FOODS_TOOL];
    const apiMessages = [systemMessage, ...messages.map(m => ({ role: m.role as "user" | "assistant", content: m.content }))];

    let response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: apiMessages,
      tools,
      max_tokens: 500,
    });

    let message = response.choices[0]?.message;
    let updatedBadFoods: string[] | undefined;
    let updatedPreferredFoods: string[] | undefined;

    // Handle tool calls
    if (message?.tool_calls && message.tool_calls.length > 0) {
      const toolResults: any[] = [];

      for (const toolCall of message.tool_calls) {
        const args = JSON.parse(toolCall.function.arguments);
        if (toolCall.function.name === "set_bad_foods") {
          updatedBadFoods = args.badFoods;
          toolResults.push({
            role: "tool" as const,
            tool_call_id: toolCall.id,
            content: JSON.stringify({ success: true, badFoods: updatedBadFoods }),
          });
        } else if (toolCall.function.name === "set_preferred_foods") {
          updatedPreferredFoods = args.preferredFoods;
          toolResults.push({
            role: "tool" as const,
            tool_call_id: toolCall.id,
            content: JSON.stringify({ success: true, preferredFoods: updatedPreferredFoods }),
          });
        }
      }

      const followUp = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [...apiMessages, message, ...toolResults],
        tools,
        max_tokens: 500,
      });

      message = followUp.choices[0]?.message;
    }

    res.json({
      message: message?.content || "I'm not sure how to respond to that.",
      badFoods: updatedBadFoods,
      preferredFoods: updatedPreferredFoods,
    });
  } catch (err: any) {
    console.error("Chat error:", err);
    res.status(500).json({ error: err.message || "Chat failed" });
  }
});
