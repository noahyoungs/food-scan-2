import { Router } from "express";
import multer from "multer";
import { openai } from "../lib/openai.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

export const scanRouter = Router();

function buildPrefsContext(badFoods: string[], preferredFoods: string[]) {
  const parts: string[] = [];
  if (badFoods.length > 0)
    parts.push(`The user wants to AVOID these foods/ingredients: ${badFoods.join(", ")}. Flag any of these as "bad" in ingredientDetails.`);
  if (preferredFoods.length > 0)
    parts.push(`The user PREFERS these foods/ingredients: ${preferredFoods.join(", ")}. Flag any of these as "good" in ingredientDetails and boost the health score when present.`);
  return parts.join("\n");
}

const FOOD_JSON_FORMAT = `Respond with valid JSON only (no markdown fences). If you can identify food, use this format:
{
  "name": "Food name",
  "description": "Brief description of this food item",
  "healthScore": 75,
  "ingredients": ["ingredient1", "ingredient2"],
  "ingredientDetails": [
    { "name": "ingredient1", "note": "Why it's good/bad/neutral", "flag": "good" },
    { "name": "ingredient2", "note": "Why it's good/bad/neutral", "flag": "neutral" }
  ]
}

If you CANNOT identify any food, ingredient label, or food product in the image, respond with:
{ "error": "A brief user-friendly explanation of what you see instead" }

healthScore: 0-100 where 100 is very healthy. Consider the user's avoidance and preference lists heavily.
flag: "good" for healthy/preferred ingredients, "bad" for unhealthy or user-avoided ones, "neutral" otherwise.`;

// POST /api/scan - Vision analysis for food photos and labels
scanRouter.post("/", upload.single("image"), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "No image provided" });
      return;
    }

    const badFoods: string[] = req.body.badFoods ? JSON.parse(req.body.badFoods) : [];
    const preferredFoods: string[] = req.body.preferredFoods ? JSON.parse(req.body.preferredFoods) : [];
    const base64Image = file.buffer.toString("base64");
    const mimeType = file.mimetype || "image/jpeg";
    const dataUrl = `data:${mimeType};base64,${base64Image}`;

    const prefsContext = buildPrefsContext(badFoods, preferredFoods);

    const systemPrompt = `You are a food ingredient analyzer. Analyze the image provided. It will be a photo of actual food/drink or a nutrition/ingredient label. Identify the food and its likely ingredients.

${prefsContext}

${FOOD_JSON_FORMAT}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            { type: "image_url", image_url: { url: dataUrl, detail: "high" } },
            { type: "text", text: "Analyze this food image." },
          ],
        },
      ],
      max_tokens: 1000,
    });

    const text = response.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(text);
    if (parsed.error) {
      res.status(422).json({ error: parsed.error });
      return;
    }
    res.json(parsed);
  } catch (err: any) {
    console.error("Scan error:", err);
    res.status(500).json({ error: err.message || "Scan failed" });
  }
});

// POST /api/scan/barcode - Image of barcode: GPT-4o reads the number, then Open Food Facts lookup
scanRouter.post("/barcode", upload.single("image"), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "No image provided" });
      return;
    }

    const badFoods: string[] = req.body.badFoods ? JSON.parse(req.body.badFoods) : [];
    const preferredFoods: string[] = req.body.preferredFoods ? JSON.parse(req.body.preferredFoods) : [];
    const base64Image = file.buffer.toString("base64");
    const mimeType = file.mimetype || "image/jpeg";
    const dataUrl = `data:${mimeType};base64,${base64Image}`;

    // Step 1: Use GPT-4o to read the barcode number from the image
    const barcodeResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You read barcode numbers from images. Look at the image and find any barcode (UPC, EAN, etc). Return ONLY the numeric barcode value as plain text — just the digits, nothing else. If you can see numbers printed below the barcode lines, return those. If you cannot find any barcode in the image, respond with exactly: NO_BARCODE`,
        },
        {
          role: "user",
          content: [
            { type: "image_url", image_url: { url: dataUrl, detail: "high" } },
            { type: "text", text: "Read the barcode number from this image." },
          ],
        },
      ],
      max_tokens: 50,
    });

    const rawBarcodeText = (barcodeResponse.choices[0]?.message?.content || "").trim();
    // Strip any non-digit characters GPT-4o might include (spaces, dashes, etc.)
    const barcodeText = rawBarcodeText.replace(/\D/g, "");

    console.log("GPT-4o barcode raw:", JSON.stringify(rawBarcodeText), "→ cleaned:", barcodeText);

    if (!barcodeText || barcodeText.length < 6 || barcodeText.length > 14) {
      res.status(422).json({ error: `Could not read a barcode from this image. Try getting a clearer photo with the barcode numbers visible, or enter the barcode manually.` });
      return;
    }

    // Step 2: Look up on Open Food Facts + analyze
    const result = await lookupAndAnalyze(barcodeText, badFoods, preferredFoods);
    console.log("Open Food Facts lookup for", barcodeText, "→ found:", !result.notFound);
    if (result.notFound) {
      res.status(404).json({ notFound: true, barcode: barcodeText });
      return;
    }
    res.json(result);
  } catch (err: any) {
    console.error("Barcode scan error:", err);
    res.status(500).json({ error: err.message || "Barcode scan failed" });
  }
});

// POST /api/scan/barcode-lookup - Manual barcode number entry
scanRouter.post("/barcode-lookup", async (req, res) => {
  try {
    const { barcode, badFoods = [], preferredFoods = [] } = req.body as {
      barcode: string;
      badFoods: string[];
      preferredFoods: string[];
    };

    if (!barcode) {
      res.status(400).json({ error: "No barcode provided" });
      return;
    }

    const result = await lookupAndAnalyze(barcode, badFoods, preferredFoods);
    if (result.notFound) {
      res.status(404).json({ notFound: true, barcode });
      return;
    }
    res.json(result);
  } catch (err: any) {
    console.error("Barcode lookup error:", err);
    res.status(500).json({ error: err.message || "Barcode lookup failed" });
  }
});

async function lookupAndAnalyze(barcode: string, badFoods: string[], preferredFoods: string[]) {
  const offResponse = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`, {
    headers: { "User-Agent": "FoodScanner/1.0 (demo app)" },
  });
  const offData = await offResponse.json() as any;

  console.log("OFF response for", barcode, "→ status:", offData.status, "product:", offData.product?.product_name);

  if (offData.status !== 1 || !offData.product) {
    return { notFound: true, barcode };
  }

  const p = offData.product;
  const productContext = `Product: ${p.product_name || "Unknown"}. Brand: ${p.brands || "Unknown"}. Ingredients: ${p.ingredients_text || "Unknown"}. Nutriscore: ${p.nutriscore_grade || "Unknown"}. Categories: ${p.categories || "Unknown"}.`;

  const prefsContext = buildPrefsContext(badFoods, preferredFoods);

  const prompt = `You are a food ingredient analyzer. The user scanned a barcode and here is the product info:
${productContext}

${prefsContext}

Respond with valid JSON only (no markdown fences):
{
  "name": "Food name",
  "description": "Brief description of this food item",
  "healthScore": 75,
  "ingredients": ["ingredient1", "ingredient2"],
  "ingredientDetails": [
    { "name": "ingredient1", "note": "Why it's good/bad/neutral", "flag": "good" },
    { "name": "ingredient2", "note": "Why it's good/bad/neutral", "flag": "neutral" }
  ]
}

healthScore: 0-100 where 100 is very healthy. Consider the user's avoidance and preference lists heavily.
flag: "good" for healthy/preferred ingredients, "bad" for unhealthy or user-avoided ones, "neutral" otherwise.`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
    max_tokens: 1000,
  });

  const text = response.choices[0]?.message?.content || "{}";
  return JSON.parse(text);
}
