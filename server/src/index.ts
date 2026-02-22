import express from "express";
import cors from "cors";
import { scanRouter } from "./routes/scan.js";
import { chatRouter } from "./routes/chat.js";
import { summaryRouter } from "./routes/summary.js";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.use("/api/scan", scanRouter);
app.use("/api/chat", chatRouter);
app.use("/api/summary", summaryRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
