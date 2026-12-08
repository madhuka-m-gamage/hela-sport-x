"use client";

import { useState } from "react";

// Share buttons: WhatsApp, Facebook, LinkedIn and "Copy link".
// They only open the other app with the link filled in. Nothing is sent
// anywhere by this website, and no tracking is added.
export default function ShareButtons({
  url,
  text,
  label = "Share",
}: {
  url: string;
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(`${text} ${url}`);

  const links = [
    { name: "WhatsApp", href: `https://wa.me/?text=${encodedText}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}` },
  ];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Older browsers: show the link so it can be copied by hand.
      window.prompt("Copy this link:", url);
    }
  }

  const button =
    "inline-flex items-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-600 hover:text-emerald-800";

  return (
    <div className="flex flex-wrap items-center gap-2" lang="en">
      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}:</span>
      {links.map((link) => (
        <a
          key={link.name}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          className={button}
        >
          {link.name}
        </a>
      ))}
      <button type="button" onClick={copyLink} className={button} aria-live="polite">
        {copied ? "Link copied ✓" : "Copy link"}
      </button>
    </div>
  );
}
