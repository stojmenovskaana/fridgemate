
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import {
  Camera,
  Upload,
  ScanLine,
  Sparkles,
  LoaderCircle,
  Plus,
  X,
  Check,
} from "lucide-react";

type DetectedIngredient = {
  id: number;
  name: string;
  selected: boolean;
};

type FridgeScannerProps = {
  existingNames: string[];
  disabled: boolean;
  onSave: (names: string[]) => Promise<number>;
};

const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const maxFileSize = 4 * 1024 * 1024;

const normalize = (name: string) =>
  name.trim().toLowerCase();

const primary =
  "flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#52633D] px-5 py-3 text-sm font-medium text-white hover:bg-[#435332] disabled:cursor-not-allowed disabled:opacity-50";

const secondary =
  "flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#A8B596] px-4 py-3 text-sm font-medium text-[#52633D] hover:bg-[#E7EBDD] disabled:cursor-not-allowed disabled:opacity-50";

export default function FridgeScanner({
  existingNames,
  disabled,
  onSave,
}: FridgeScannerProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  const [detected, setDetected] =
    useState<DetectedIngredient[]>([]);

  const [scanned, setScanned] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const busy = disabled || scanning || saving;

  const existing = new Set(
    existingNames.map(normalize)
  );

  const selectedNames = new Map<string, string>();

  for (const item of detected) {
    const name = item.name.trim();
    const key = normalize(name);

    if (
      item.selected &&
      name &&
      !existing.has(key)
    ) {
      selectedNames.set(key, name);
    }
  }

  function chooseFile(chosen?: File) {
    if (!chosen || busy) return;

    setError("");
    setNotice("");

    if (!allowedTypes.includes(chosen.type)) {
      setError(
        "Please choose a JPG, PNG or WEBP image."
      );
      return;
    }

    if (
      !chosen.size ||
      chosen.size > maxFileSize
    ) {
      setError(
        "Please choose an image no larger than 4 MB."
      );
      return;
    }

    setFile(chosen);
    setPreview(URL.createObjectURL(chosen));
    setDetected([]);
    setScanned(false);
  }

  function clearPhoto() {
    if (busy) return;

    setFile(null);
    setPreview("");
    setDetected([]);
    setScanned(false);
    setError("");
    setNotice("");
  }

  async function scanPhoto() {
    if (!file || busy) return;

    setScanning(true);
    setScanned(false);
    setDetected([]);
    setError("");
    setNotice("");

    try {
      const form = new FormData();

      form.append("image", file);

      const response = await fetch(
        "/api/scan-fridge",
        {
          method: "POST",
          body: form,
        }
      );

      const result: unknown = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        const message =
          result &&
          typeof result === "object" &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Unable to scan your fridge. Please try again.";

        throw new Error(message);
      }

      if (
        !result ||
        typeof result !== "object" ||
        !("ingredients" in result) ||
        !Array.isArray(result.ingredients)
      ) {
        throw new Error(
          "Invalid scan result. Please try again."
        );
      }

      const unique = new Map<string, string>();

      for (const value of result.ingredients) {
        if (typeof value !== "string") continue;

        const name = value.trim();

        if (name && name.length <= 80) {
          unique.set(normalize(name), name);
        }
      }

      setDetected(
        Array.from(unique.values())
          .slice(0, 100)
          .map((name) => ({
            id: nextId.current++,
            name,
            selected: !existing.has(normalize(name)),
          }))
      );

      setScanned(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to scan your fridge."
      );
    } finally {
      setScanning(false);
    }
  }

  function changeIngredient(
    id: number,
    patch: Partial<
      Pick<DetectedIngredient, "name" | "selected">
    >
  ) {
    setDetected((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, ...patch }
          : item
      )
    );

    setError("");
    setNotice("");
  }

  async function saveDetected() {
    if (busy || !selectedNames.size) return;

    if (
      detected.some(
        (item) =>
          item.selected &&
          (
            !item.name.trim() ||
            item.name.trim().length > 80
          )
      )
    ) {
      setError(
        "Please enter a valid name for every selected ingredient."
      );
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const count = await onSave(
        Array.from(selectedNames.values())
      );

      setDetected([]);
      setScanned(false);
      setFile(null);
      setPreview("");

      setNotice(
        count
          ? `${count} ingredient${count === 1 ? "" : "s"} added to your fridge.`
          : "These ingredients are already in your fridge."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save ingredients. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="min-w-0">
      <h2 className="text-xl font-semibold text-[#2A3312] sm:text-2xl">
        Scan your fridge
      </h2>

      <p className="mt-2 text-sm text-[#777D70]">
        Take or upload a photo and let AI identify your ingredients.
      </p>

      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={busy}
        aria-label="Choose fridge photo"
        onChange={(e) => {
          chooseFile(e.currentTarget.files?.[0]);
          e.currentTarget.value = "";
        }}
      />

      {/* Upload photo */}

      {!file ? (
        <div
          className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-[#A8B596] bg-white px-5 py-10 text-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            chooseFile(e.dataTransfer.files[0]);
          }}
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E7EBDD] text-[#52633D]">
            <Camera
              size={30}
              strokeWidth={1.6}
            />
          </div>

          <h3 className="mt-4 font-medium text-[#34462E]">
            Upload a photo of your fridge
          </h3>

          <p className="mt-2 text-sm text-[#777D70]">
            Drag and drop an image or choose one from your device.
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() => fileInput.current?.click()}
            className={`${primary} mt-5`}
          >
            <Upload size={18} />
            Choose photo
          </button>

          <p className="mt-3 text-xs text-[#777D70]">
            JPG, PNG or WEBP · Up to 4 MB
          </p>
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-[#E2E4DC] bg-white p-4">

          {/* Image preview */}

          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#F0F2E9]">
            {preview && (
              <Image
                src={preview}
                alt="Your uploaded fridge photo"
                fill
                unoptimized
                sizes="(max-width: 1023px) 100vw, 700px"
                className="object-contain"
              />
            )}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-xs text-[#777D70]">
              {file.name}
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={clearPhoto}
              aria-label="Remove photo"
              className="cursor-pointer rounded-lg p-2 text-[#777D70] hover:bg-[#E7EBDD] disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={busy}
              className={secondary}
              onClick={() => fileInput.current?.click()}
            >
              <Upload size={17} />
              Change photo
            </button>

            <button
              type="button"
              disabled={busy}
              className={primary}
              onClick={scanPhoto}
            >
              {scanning ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <ScanLine size={18} />
              )}

              {scanning
                ? "Scanning..."
                : scanned
                  ? "Scan again"
                  : "Scan photo"}
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#777D70]">
            Your photo is sent to Google Gemini for AI analysis.
            FridgeMate does not save the photo in your inventory.
            Avoid including personal information.
          </p>
        </div>
      )}

      {/* Loading and feedback messages */}

      {scanning && (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 text-sm text-[#52633D]"
        >
          <LoaderCircle
            size={16}
            className="animate-spin"
          />

          Identifying visible ingredients...
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {notice && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-[#C8D3BD] bg-[#E7EBDD] p-3 text-sm text-[#34462E]"
        >
          {notice}
        </p>
      )}

      {/* Detected ingredients */}

      {scanned && (
        <div className="mt-7 border-t border-[#E2E4DC] pt-5">
          <div className="flex items-center gap-2 text-[#34462E]">
            <Sparkles size={22} />

            <h3 className="text-lg font-semibold">
              Detected ingredients
            </h3>
          </div>

          <p className="mt-2 text-sm text-[#777D70]">
            AI can make mistakes. Edit the names and select only
            the ingredients you actually have.
          </p>

          {detected.length === 0 && (
            <p className="mt-4 rounded-xl bg-[#F0F2E9] p-4 text-sm text-[#777D70]">
              No ingredients found. Try a clearer photo or add
              an ingredient below.
            </p>
          )}

          <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto">
            {detected.map((item, index) => {
              const alreadyAdded = existing.has(
                normalize(item.name)
              );

              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-[#E2E4DC] bg-white p-3"
                >
                  <input
                    type="checkbox"
                    checked={item.selected && !alreadyAdded}
                    disabled={busy || alreadyAdded}
                    onChange={(e) =>
                      changeIngredient(item.id, {
                        selected: e.target.checked,
                      })
                    }
                    aria-label={`Select ingredient ${index + 1}`}
                    className="mt-2.5 h-4 w-4 shrink-0 accent-[#52633D]"
                  />

                  <div className="min-w-0 flex-1">
                    <input
                      value={item.name}
                      maxLength={80}
                      disabled={busy}
                      onChange={(e) =>
                        changeIngredient(item.id, {
                          name: e.target.value,
                        })
                      }
                      aria-label={`Ingredient ${index + 1} name`}
                      placeholder="Ingredient name"
                      className="w-full rounded-lg border border-[#DDD7C8] bg-white px-3 py-2 text-sm outline-none focus:border-[#52633D]"
                    />

                    {alreadyAdded && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-[#777D70]">
                        <Check size={13} />
                        Already in your fridge
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Remove detected ingredient ${index + 1}`}
                    onClick={() =>
                      setDetected((previous) =>
                        previous.filter(
                          (entry) => entry.id !== item.id
                        )
                      )
                    }
                    className="cursor-pointer rounded-lg p-2 text-[#777D70] hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  >
                    <X size={17} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Add an ingredient missed by AI */}

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              const id = nextId.current++;

              setDetected((previous) => [
                ...previous,
                {
                  id,
                  name: "",
                  selected: true,
                },
              ]);
            }}
            className={`${secondary} mt-3`}
          >
            <Plus size={17} />
            Add missing ingredient
          </button>

          {/* Save confirmed ingredients */}

          <button
            type="button"
            disabled={busy || !selectedNames.size}
            onClick={saveDetected}
            className={`${primary} mt-5 w-full`}
          >
            {saving ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <Plus size={18} />
            )}

            {saving
              ? "Saving..."
              : `Add ${selectedNames.size} ingredients to my fridge`}
          </button>
        </div>
      )}
    </section>
  );
}
