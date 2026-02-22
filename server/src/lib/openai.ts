import OpenAI from "openai";
import dotenv from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, "../../../.env") });

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
