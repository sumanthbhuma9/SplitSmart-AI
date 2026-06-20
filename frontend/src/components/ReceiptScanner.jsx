import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload, X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { aiService } from "../services/aiService.js";

export default function ReceiptScanner({ onResult, onClose }) {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      return toast.error("Please select an image file");
    }

    if (file.size > 10 * 1024 * 1024) {
      return toast.error("Image must be under 10MB");
    }

    setPreview(URL.createObjectURL(file));

    // Convert to base64
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(",")[1];
      setImage({ base64, mimeType: file.type });
    };
    reader.readAsDataURL(file);
  };

  const handleScan = async () => {
    if (!image) return toast.error("Please select an image first");

    setLoading(true);
    try {
      const result = await aiService.scanReceipt(image.base64, image.mimeType);
      if (result.data) {
        toast.success("Receipt scanned successfully!");
        onResult?.(result.data);
      } else {
        toast.error("Could not extract data from receipt");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to scan receipt");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-brand-500" />
          <p className="font-display font-semibold text-sm">AI Receipt Scanner</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="btn-ghost !p-1.5">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div
        onClick={() => fileRef.current?.click()}
        className="relative border-2 border-dashed border-ink-200 dark:border-white/10 rounded-2xl p-6 text-center cursor-pointer hover:border-brand-400 hover:bg-brand-50/10 dark:hover:bg-brand-900/10 transition group"
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFile}
          className="hidden"
        />
        {preview ? (
          <img
            src={preview}
            alt="Receipt preview"
            className="max-h-48 mx-auto rounded-xl object-contain"
          />
        ) : (
          <>
            <Upload className="h-8 w-8 mx-auto text-ink-300 dark:text-ink-500 group-hover:text-brand-400 transition" />
            <p className="text-sm text-ink-500 dark:text-ink-400 mt-2">
              Take a photo or upload a receipt
            </p>
            <p className="text-xs text-ink-400 mt-1">
              Supports JPG, PNG · Max 10MB
            </p>
          </>
        )}
      </div>

      {image && (
        <div className="flex gap-2">
          <button
            onClick={() => { setImage(null); setPreview(null); }}
            className="btn-ghost flex-1"
          >
            Clear
          </button>
          <button
            onClick={handleScan}
            disabled={loading}
            className="btn-primary flex-1"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            {loading ? "Scanning…" : "Scan Receipt"}
          </button>
        </div>
      )}
    </div>
  );
}
