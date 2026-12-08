import type { MetadataRoute } from "next";

/*
 * Update 23: makes the website installable as an app
 * ("Add to Home screen" / "Install app"). It then opens full screen
 * with its own icon. Website updates reach the app automatically.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "HELASPORTX",
    short_name: "HELASPORTX",
    description:
      "Find sports clubs, gyms, pools, courts, academies and events in all 25 districts of Sri Lanka.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#101B2D",
    theme_color: "#101B2D",
    categories: ["sports", "lifestyle", "health"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Search the directory", url: "/directory" },
      { name: "My account", url: "/account" },
    ],
  };
}
