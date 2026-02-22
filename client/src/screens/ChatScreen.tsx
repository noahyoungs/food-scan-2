import { useState, useEffect, useRef } from "react";
import {
  getBadFoods,
  setBadFoods,
  getPreferredFoods,
  setPreferredFoods,
  getChatHistory,
  setChatHistory,
} from "../lib/storage";
import { sendChatMessage } from "../lib/api";
import type { ChatMessage } from "../types";
import ChatBubble from "../components/ChatBubble";

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [badFoods, setBadFoodsState] = useState<string[]>([]);
  const [preferredFoods, setPreferredFoodsState] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(getChatHistory());
    setBadFoodsState(getBadFoods());
    setPreferredFoodsState(getPreferredFoods());
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function handleSend() {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setChatHistory(updated);
    setInput("");
    setLoading(true);

    try {
      const result = await sendChatMessage(updated, badFoods, preferredFoods);
      const assistantMsg: ChatMessage = { role: "assistant", content: result.message };
      const withReply = [...updated, assistantMsg];
      setMessages(withReply);
      setChatHistory(withReply);

      if (result.badFoods) {
        setBadFoods(result.badFoods);
        setBadFoodsState(result.badFoods);
      }
      if (result.preferredFoods) {
        setPreferredFoods(result.preferredFoods);
        setPreferredFoodsState(result.preferredFoods);
      }
    } catch {
      const errMsg: ChatMessage = {
        role: "assistant",
        content: "Sorry, something went wrong. Please try again.",
      };
      const withErr = [...updated, errMsg];
      setMessages(withErr);
      setChatHistory(withErr);
    } finally {
      setLoading(false);
    }
  }

  function removeBadFood(food: string) {
    const updated = badFoods.filter((f) => f !== food);
    setBadFoods(updated);
    setBadFoodsState(updated);
  }

  function removePreferredFood(food: string) {
    const updated = preferredFoods.filter((f) => f !== food);
    setPreferredFoods(updated);
    setPreferredFoodsState(updated);
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)]">
      <div className="p-4 border-b border-gray-100">
        <h1 className="text-lg font-bold text-gray-800">Dietary Preferences</h1>
        {preferredFoods.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            <span className="text-xs text-gray-400 self-center mr-1">Prefer:</span>
            {preferredFoods.map((food) => (
              <span
                key={food}
                className="inline-flex items-center gap-1 bg-green-50 text-green-600 text-xs px-2 py-1 rounded-full"
              >
                {food}
                <button onClick={() => removePreferredFood(food)} className="hover:text-green-800">
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        {badFoods.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            <span className="text-xs text-gray-400 self-center mr-1">Avoid:</span>
            {badFoods.map((food) => (
              <span
                key={food}
                className="inline-flex items-center gap-1 bg-red-50 text-red-600 text-xs px-2 py-1 rounded-full"
              >
                {food}
                <button onClick={() => removeBadFood(food)} className="hover:text-red-800">
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 text-sm mt-12">
            <p>Tell me about your dietary preferences,</p>
            <p>allergies, or foods you want to avoid or prefer.</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <ChatBubble key={i} {...msg} />
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-2 text-sm text-gray-400 animate-pulse">
              Thinking...
            </div>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-gray-100 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="e.g., I prefer whole grains and avoid gluten..."
          className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-base focus:outline-none focus:border-green-400"
        />
        <button
          onClick={handleSend}
          disabled={loading || !input.trim()}
          className="bg-green-500 text-white rounded-xl px-4 py-2.5 font-medium text-sm disabled:opacity-50"
        >
          Send
        </button>
      </div>
    </div>
  );
}
