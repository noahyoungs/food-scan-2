import type { ChatMessage } from "../types";

export async function scanImage(imageFile: File, badFoods: string[], preferredFoods: string[]) {
  const formData = new FormData();
  formData.append("image", imageFile);
  formData.append("badFoods", JSON.stringify(badFoods));
  formData.append("preferredFoods", JSON.stringify(preferredFoods));

  const res = await fetch("/api/scan", { method: "POST", body: formData });
  if (!res.ok) throw new Error((await res.json()).error || "Scan failed");
  return res.json();
}

export async function scanBarcodeImage(imageFile: File, badFoods: string[], preferredFoods: string[]) {
  const formData = new FormData();
  formData.append("image", imageFile);
  formData.append("badFoods", JSON.stringify(badFoods));
  formData.append("preferredFoods", JSON.stringify(preferredFoods));

  const res = await fetch("/api/scan/barcode", { method: "POST", body: formData });
  if (res.status === 404) {
    const data = await res.json();
    return { notFound: true, barcode: data.barcode };
  }
  if (!res.ok) throw new Error((await res.json()).error || "Barcode lookup failed");
  return res.json();
}

export async function scanBarcodeManual(barcode: string, badFoods: string[], preferredFoods: string[]) {
  const res = await fetch("/api/scan/barcode-lookup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ barcode, badFoods, preferredFoods }),
  });
  if (res.status === 404) {
    const data = await res.json();
    return { notFound: true, barcode: data.barcode };
  }
  if (!res.ok) throw new Error((await res.json()).error || "Barcode lookup failed");
  return res.json();
}

export async function sendChatMessage(messages: ChatMessage[], badFoods: string[], preferredFoods: string[]) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, badFoods, preferredFoods }),
  });
  if (!res.ok) throw new Error((await res.json()).error || "Chat failed");
  return res.json() as Promise<{ message: string; badFoods?: string[]; preferredFoods?: string[] }>;
}

export async function fetchSummary(
  eatenFoods: { name: string; healthScore: number; ingredients: string[] }[],
  badFoods: string[],
  preferredFoods: string[]
) {
  const res = await fetch("/api/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eatenFoods, badFoods, preferredFoods }),
  });
  if (!res.ok) throw new Error((await res.json()).error || "Summary failed");
  return res.json() as Promise<{ summary: string }>;
}
