"use client";

/* Update 26b: ready-made messages for the administrator. Tapping one puts
   the text in the message box, where it can still be changed. */
const reasons = [
  "Please add a link to your own public page (Facebook, Instagram or website) so we can check the profile.",
  "Please choose the right category for your profile.",
  "Please write a short description of what you offer (at least 2 sentences).",
  "Please use your business or coaching name, not a slogan.",
  "This profile is a duplicate of an existing listing. Please claim the existing listing instead.",
  "We could not confirm that you represent this organisation.",
  "This is not a sport, fitness or health service, so it cannot be listed.",
];

export default function ReasonPicker({ targetId }: { targetId: string }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {reasons.map((reason) => (
        <button
          key={reason}
          type="button"
          onClick={() => {
            const box = document.getElementById(targetId) as HTMLTextAreaElement | null;
            if (box) {
              box.value = reason;
              box.focus();
            }
          }}
          className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-left text-xs font-semibold text-slate-700 hover:border-emerald-600"
        >
          {reason.length > 60 ? `${reason.slice(0, 57)}…` : reason}
        </button>
      ))}
    </div>
  );
}
