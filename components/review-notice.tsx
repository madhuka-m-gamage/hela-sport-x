"use client";

import { useEffect, useState } from "react";

/* Update 60: shows "saved" / error messages after a review form is sent (read from the address). */
export default function ReviewNotice() {
  const [note, setNote] = useState<{ kind: "done" | "error"; text: string } | null>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      const q = new URLSearchParams(window.location.search);
      const done = q.get("done");
      const error = q.get("error");
      if (done) setNote({ kind: "done", text: done.slice(0, 200) });
      else if (error) setNote({ kind: "error", text: error.slice(0, 200) });
    }, 0);
    return () => clearTimeout(t);
  }, []);
  if (!note) return null;
  return (
    <p
      role="status"
      className={`mt-4 rounded-xl border p-3 text-sm ${note.kind === "done" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`}
    >
      {note.text}
    </p>
  );
}
