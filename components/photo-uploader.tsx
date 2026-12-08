"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addPhoto } from "../app/account/photos/actions";
import { createClient } from "../lib/supabase/client";

const BUCKET = "listing-photos";
const MAX_SIDE = 1600;
const MAX_BYTES = 1024 * 1024;

type Prepared = { blob: Blob; ext: "webp" | "jpg"; width: number; height: number };

/* A random file name. Works on plain http too (local testing). */
function randomId() {
  if (typeof crypto.randomUUID === "function" && window.isSecureContext) {
    return crypto.randomUUID();
  }
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/* Make the photo smaller in the browser before it is sent. */
async function preparePhoto(file: File): Promise<Prepared> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose a photo (JPG, PNG or WebP).");
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This photo could not be opened. Please choose a JPG, PNG or WebP photo.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  let width = Math.round(bitmap.width * scale);
  let height = Math.round(bitmap.height * scale);

  for (let attempt = 0; attempt < 4; attempt++) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare the photo.");
    context.drawImage(bitmap, 0, 0, width, height);

    let blob = await canvasToBlob(canvas, "image/webp", 0.8);
    let ext: Prepared["ext"] = "webp";
    if (!blob || blob.type !== "image/webp") {
      blob = await canvasToBlob(canvas, "image/jpeg", 0.82);
      ext = "jpg";
    }
    if (blob && blob.size <= MAX_BYTES) {
      bitmap.close();
      return { blob, ext, width, height };
    }
    width = Math.round(width * 0.8);
    height = Math.round(height * 0.8);
  }
  bitmap.close();
  throw new Error("This photo is too large. Please choose a smaller one.");
}

export default function PhotoUploader({
  listingId,
  purpose = "GALLERY",
}: {
  listingId: string;
  purpose?: "GALLERY" | "LOGO";
}) {
  const isLogo = purpose === "LOGO";
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [rights, setRights] = useState(false);
  const [children, setChildren] = useState(false);
  const [personal, setPersonal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "done"; text: string } | null>(null);

  const ready = file && rights && children && personal && !busy;

  async function send() {
    if (!file) return;
    setBusy(true);
    setMessage(null);
    try {
      const prepared = await preparePhoto(file);
      const path = `${listingId}/${randomId()}.${prepared.ext}`;
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, prepared.blob, {
          contentType: prepared.ext === "webp" ? "image/webp" : "image/jpeg",
          upsert: false,
        });
      if (uploadError) {
        throw new Error("The upload did not work. Please check your connection and try again.");
      }
      const result = await addPhoto({
        listingId,
        path,
        caption,
        width: prepared.width,
        height: prepared.height,
        confirmsRights: rights,
        confirmsChildren: children,
        confirmsNoPersonal: personal,
        purpose,
      });
      if (result.error) throw new Error(result.error);

      setFile(null);
      setCaption("");
      setRights(false);
      setChildren(false);
      setPersonal(false);
      setMessage({
        kind: "done",
        text: isLogo
          ? "Logo sent. It will appear on your profile after our review."
          : "Photo sent. It will appear on your profile after our review.",
      });
      router.refresh();
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Something went wrong. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="font-extrabold">{isLogo ? "Logo or profile picture" : "Add a photo"}</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        {isLogo
          ? "A square logo works best (your club badge, business logo or a clear photo of the coach). It is shown at the top of your profile and in lists."
          : "Your place, your team in action or your event. The photo is made smaller on your device before it is sent."}
      </p>

      <label className="mt-4 block text-sm font-bold text-slate-800">
        Photo
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-2 block w-full text-sm text-slate-700 file:mr-3 file:rounded-xl file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:font-bold file:text-emerald-900"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          disabled={busy}
        />
      </label>

      <label className="mt-4 block text-sm font-bold text-slate-800">
        Short caption (optional)
        <input
          type="text"
          maxLength={140}
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          placeholder="For example: Our indoor court"
          className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal"
          disabled={busy}
        />
      </label>

      <fieldset className="mt-4 space-y-2 text-sm leading-6 text-slate-700">
        <legend className="font-bold text-slate-800">Please confirm</legend>
        <label className="flex gap-2">
          <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} disabled={busy} />
          I took this photo, or I have permission to use it.
        </label>
        <label className="flex gap-2">
          <input type="checkbox" checked={children} onChange={(e) => setChildren(e.target.checked)} disabled={busy} />
          No child can be recognised in it, unless their parents agreed.
        </label>
        <label className="flex gap-2">
          <input type="checkbox" checked={personal} onChange={(e) => setPersonal(e.target.checked)} disabled={busy} />
          It shows no ID cards, documents, phone numbers or other personal details.
        </label>
      </fieldset>

      <button
        type="button"
        onClick={send}
        disabled={!ready}
        className="mt-5 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {busy ? "Sending…" : isLogo ? "Send logo for review" : "Send photo for review"}
      </button>

      {message && (
        <p
          className={`mt-4 rounded-xl p-3 text-sm ${
            message.kind === "error"
              ? "border border-red-200 bg-red-50 text-red-900"
              : "border border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
