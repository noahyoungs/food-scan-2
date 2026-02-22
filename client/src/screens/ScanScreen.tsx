import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { scanImage, scanBarcodeImage, scanBarcodeManual } from "../lib/api";
import { getBadFoods, getPreferredFoods } from "../lib/storage";
import type { ScanResult } from "../types";

type ScanMode = "choose" | "food" | "barcode";

function resizeImage(file: File, maxDim: number): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width <= maxDim && height <= maxDim) {
        resolve(file);
        return;
      }
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => resolve(new File([blob!], file.name, { type: "image/jpeg" })),
        "image/jpeg",
        0.85
      );
    };
    img.src = url;
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

export default function ScanScreen() {
  const [mode, setMode] = useState<ScanMode>("choose");
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualBarcode, setManualBarcode] = useState("");
  const [barcodeNotFound, setBarcodeNotFound] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const selectedFile = useRef<File | null>(null);

  function reset() {
    setPreview(null);
    setError(null);
    setManualBarcode("");
    setBarcodeNotFound(null);
    selectedFile.current = null;
    setMode("choose");
    if (fileRef.current) fileRef.current.value = "";
  }

  function pickMode(m: "food" | "barcode") {
    setMode(m);
    setError(null);
    setTimeout(() => fileRef.current?.click(), 50);
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      if (!preview) setMode("choose");
      return;
    }
    setError(null);
    const resized = await resizeImage(file, 1024);
    selectedFile.current = resized;
    const dataUrl = await fileToDataUrl(resized);
    setPreview(dataUrl);
  }

  function handleResult(result: any, imageDataUrl: string) {
    if (result.notFound) {
      setBarcodeNotFound(result.barcode);
      return;
    }
    if (result.error) {
      setError(result.error);
      return;
    }
    const scanResult: ScanResult = {
      id: crypto.randomUUID(),
      name: result.name,
      description: result.description,
      healthScore: result.healthScore,
      ingredients: result.ingredients,
      ingredientDetails: result.ingredientDetails,
      imageDataUrl,
      scannedAt: new Date().toISOString(),
    };
    navigate("/result", { state: { scanResult } });
  }

  async function handleScan() {
    if (!selectedFile.current || !preview) return;
    setLoading(true);
    setError(null);
    setBarcodeNotFound(null);
    try {
      const badFoods = getBadFoods();
      const preferredFoods = getPreferredFoods();

      let result;
      if (mode === "barcode") {
        result = await scanBarcodeImage(selectedFile.current, badFoods, preferredFoods);
      } else {
        result = await scanImage(selectedFile.current, badFoods, preferredFoods);
      }
      handleResult(result, preview);
    } catch (err: any) {
      setError(err.message || "Scan failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleManualBarcode() {
    const code = manualBarcode.trim();
    if (!code) return;
    setLoading(true);
    setError(null);
    setBarcodeNotFound(null);
    try {
      const badFoods = getBadFoods();
      const preferredFoods = getPreferredFoods();
      const result = await scanBarcodeManual(code, badFoods, preferredFoods);
      handleResult(result, "");
    } catch (err: any) {
      setError(err.message || "Barcode lookup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-6 p-6">
      <div className="flex items-center justify-between w-full max-w-sm">
        <div className="w-14" />
        <div className="flex flex-col items-center">
          <h1 className="text-2xl font-bold text-green-500">Chewise</h1>
          <p className="text-xs text-gray-400">Scan & analyze your food</p>
        </div>
        <button
          onClick={() => {
            if (confirm("Clear all data? This removes your food log, preferences, and chat history.")) {
              localStorage.clear();
              window.location.reload();
            }
          }}
          className="text-xs text-gray-300 hover:text-gray-500 w-14 text-right"
        >
          Reset
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="hidden"
      />

      {mode === "choose" && !preview && (
        <>
          <p className="text-sm text-gray-500 text-center">
            What would you like to scan?
          </p>
          <div className="flex flex-col gap-3 w-full max-w-sm">
            <button
              onClick={() => pickMode("food")}
              className="w-full h-32 rounded-2xl border-2 border-dashed border-green-300 bg-green-50 flex flex-col items-center justify-center gap-2 text-green-600"
            >
              <span className="text-3xl">📷</span>
              <span className="font-semibold">Food or Ingredient Label</span>
              <span className="text-xs text-green-500">Take a photo of food or its label</span>
            </button>
            <button
              onClick={() => pickMode("barcode")}
              className="w-full h-32 rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50 flex flex-col items-center justify-center gap-2 text-orange-600"
            >
              <span className="text-3xl">📊</span>
              <span className="font-semibold">Barcode</span>
              <span className="text-xs text-orange-500">Scan a product barcode</span>
            </button>
          </div>

          <div className="w-full max-w-sm">
            <div className="flex items-center gap-2 my-1">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs text-gray-400">or enter barcode manually</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                inputMode="numeric"
                value={manualBarcode}
                onChange={(e) => setManualBarcode(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleManualBarcode()}
                placeholder="e.g. 0049000042566"
                className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-base focus:outline-none focus:border-orange-400"
              />
              <button
                onClick={handleManualBarcode}
                disabled={loading || !manualBarcode.trim()}
                className="bg-orange-500 text-white rounded-xl px-4 py-2.5 font-medium text-sm disabled:opacity-50"
              >
                {loading ? "..." : "Look up"}
              </button>
            </div>
          </div>
        </>
      )}

      {preview && !barcodeNotFound && (
        <div className="flex flex-col items-center gap-4 w-full">
          <div className="text-xs font-medium text-gray-400 uppercase tracking-wide">
            {mode === "barcode" ? "Barcode Scan" : "Food / Label Scan"}
          </div>
          <img
            src={preview}
            alt="Preview"
            className="w-full max-w-sm rounded-2xl shadow-md object-cover max-h-72"
          />
          <div className="flex gap-3 w-full max-w-sm">
            <button
              onClick={reset}
              className="flex-1 py-3 rounded-xl border border-gray-300 text-gray-600 font-medium"
            >
              Back
            </button>
            <button
              onClick={handleScan}
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-green-500 text-white font-semibold disabled:opacity-50"
            >
              {loading ? "Analyzing..." : "Analyze"}
            </button>
          </div>
        </div>
      )}

      {barcodeNotFound && (
        <div className="flex flex-col items-center gap-4 w-full max-w-sm">
          <div className="w-full bg-orange-50 rounded-2xl p-6 flex flex-col items-center gap-3">
            <span className="text-4xl">🔍</span>
            <h2 className="font-bold text-gray-800 text-lg">Product Not Found</h2>
            <p className="text-sm text-gray-600 text-center">
              Barcode <span className="font-mono font-semibold">{barcodeNotFound}</span> isn't in our database.
            </p>
            <p className="text-xs text-gray-400 text-center">
              Try scanning the ingredient label on the packaging instead — we can analyze that directly.
            </p>
          </div>
          <div className="flex gap-3 w-full">
            <button
              onClick={reset}
              className="flex-1 py-3 rounded-xl border border-gray-300 text-gray-600 font-medium"
            >
              Start Over
            </button>
            <button
              onClick={() => {
                setBarcodeNotFound(null);
                setPreview(null);
                setError(null);
                selectedFile.current = null;
                setMode("food");
                if (fileRef.current) fileRef.current.value = "";
                setTimeout(() => fileRef.current?.click(), 50);
              }}
              className="flex-1 py-3 rounded-xl bg-green-500 text-white font-semibold"
            >
              Scan Label Instead
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-3 w-full max-w-sm text-center">
          {error}
        </div>
      )}
    </div>
  );
}
