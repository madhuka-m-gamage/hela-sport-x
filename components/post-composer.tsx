"use client";

import { useState } from "react";
import { createClient } from "../lib/supabase/client";
import { createPost } from "../app/posts/actions";

const MAX_SIDE = 1440;

async function smallerPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a picture (JPG, PNG or WebP).");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) throw new Error("Your browser could not prepare the picture.");
  return blob;
}

const kinds = [
  ["POST", "Update", "Stays on your profile. Followers get a notification."],
  ["STORY", "Story", "Shows for 24 hours (you can keep it in a highlight)."],
  ["ACTIVITY", "Group activity", "A run, class or game people can join. Has a date and a public meeting place."],
] as const;

/* Update 27: the owner writes an update, a story or a group activity. */
export default function PostComposer({ listingId, trusted }: { listingId: string; trusted: boolean }) {
  const [kind, setKind] = useState<"POST" | "STORY" | "ACTIVITY">("POST");
  const [photoPath, setPhotoPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    setMessage(null);
    try {
      const blob = await smallerPhoto(file);
      const path = `${listingId}/posts/${Date.now()}.jpg`;
      const { error } = await createClient().storage.from("listing-photos").upload(path, blob, {
        contentType: "image/jpeg",
        upsert: false,
      });
      if (error) throw new Error("The photo could not be uploaded. Please try again.");
      setPhotoPath(path);
      setMessage(trusted ? "Photo ready." : "Photo ready. It will show after our team checks it.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm";

  return (
    <form action={createPost} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <input type="hidden" name="listing_id" value={listingId} />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="photo_path" value={photoPath} />

      <fieldset>
        <legend className="text-sm font-bold text-slate-800">What do you want to share?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {kinds.map(([value, label, hint]) => (
            <label
              key={value}
              className={`cursor-pointer rounded-2xl border p-3 text-sm ${
                kind === value ? "border-emerald-600 bg-emerald-50" : "border-slate-200 bg-white"
              }`}
            >
              <input
                type="radio"
                name="kind_choice"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
                className="sr-only"
              />
              <span className="block font-bold text-slate-900">{label}</span>
              <span className="mt-1 block text-xs leading-5 text-slate-600">{hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block text-sm font-bold text-slate-800">
        Text (up to 500 letters)
        <textarea
          name="body"
          required
          maxLength={500}
          rows={3}
          placeholder={
            kind === "ACTIVITY"
              ? "For example: Easy 5 km run around Kandy Lake. All levels welcome."
              : "For example: New yoga class every Saturday at 7 am."
          }
          className={input}
        />
      </label>

      {kind === "ACTIVITY" && (
        <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3">
          <label className="text-sm font-bold text-slate-800">
            Date
            <input type="date" name="date" required className={input} />
          </label>
          <label className="text-sm font-bold text-slate-800">
            Time (Sri Lanka)
            <input type="time" name="time" required className={input} />
          </label>
          <label className="text-sm font-bold text-slate-800 sm:col-span-3">
            Meeting place (a public place)
            <input
              name="meeting_place"
              required
              maxLength={150}
              placeholder="For example: Kandy Lake, near the Queen's Hotel side"
              className={input}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-800 sm:col-span-3">
            <input type="checkbox" name="for_kids" value="true" className="accent-emerald-700" />
            Children can join (a parent or guardian must come with them)
          </label>
        </div>
      )}

      <div>
        <label className="inline-flex cursor-pointer items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-emerald-600">
          {busy ? "Uploading…" : photoPath ? "Change photo" : "Add a photo (optional)"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) upload(file);
              event.target.value = "";
            }}
          />
        </label>
        {message && <p className="mt-2 text-sm text-slate-700">{message}</p>}
      </div>

      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          required
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
          className="mt-1 accent-emerald-700"
        />
        I may share this photo and text. No child can be recognised without a
        parent&apos;s permission, and there are no phone numbers or private
        details in it.
      </label>

      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-900 disabled:opacity-50"
      >
        {kind === "STORY" ? "Share story" : kind === "ACTIVITY" ? "Post activity" : "Post update"}
      </button>
    </form>
  );
}
