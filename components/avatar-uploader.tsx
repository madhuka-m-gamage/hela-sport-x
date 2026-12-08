"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../lib/supabase/client";

const SIDE = 320;

/* Make a small square picture in the browser. */
async function squarePicture(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a picture (JPG, PNG or WebP).");
  const bitmap = await createImageBitmap(file);
  const size = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not prepare the picture.");
  context.drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, SIDE, SIDE);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("Your browser could not prepare the picture.");
  return blob;
}

/* Update 26b: the person's own picture, shown in the menu at the top right. */
export default function AvatarUploader({ hasCustom }: { hasCustom: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please log in again.");
      const blob = await squarePicture(file);
      const path = `${auth.user.id}/${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, blob, {
        contentType: "image/jpeg",
        upsert: false,
      });
      if (uploadError) throw new Error("The picture could not be uploaded. Please try again.");
      const { data: url } = supabase.storage.from("avatars").getPublicUrl(path);
      const old = auth.user.user_metadata?.custom_avatar_path as string | undefined;
      const { error } = await supabase.auth.updateUser({
        data: { custom_avatar_url: url.publicUrl, custom_avatar_path: path },
      });
      if (error) throw new Error("The picture could not be saved. Please try again.");
      if (old) await supabase.storage.from("avatars").remove([old]);
      setMessage("Saved. Your new picture shows at the top right.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function removePicture() {
    setBusy(true);
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    const old = auth.user?.user_metadata?.custom_avatar_path as string | undefined;
    await supabase.auth.updateUser({ data: { custom_avatar_url: null, custom_avatar_path: null } });
    if (old) await supabase.storage.from("avatars").remove([old]);
    setBusy(false);
    setMessage("Removed. Your Google picture (or your first letter) shows again.");
    router.refresh();
  }

  return (
    <div>
      <label className="inline-flex cursor-pointer items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-emerald-600">
        {busy ? "Saving…" : "Choose a picture"}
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
      {hasCustom && (
        <button type="button" onClick={removePicture} disabled={busy} className="ml-3 text-sm font-semibold text-slate-500 underline">
          Remove my picture
        </button>
      )}
      <p className="mt-2 text-xs text-slate-500">
        Use a clear photo of yourself or your logo. No other people, no children.
      </p>
      {message && <p className="mt-2 text-sm text-slate-800">{message}</p>}
    </div>
  );
}
