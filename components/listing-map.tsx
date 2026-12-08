"use client";

import { useEffect, useRef, useState } from "react";
import type { MapPoint } from "../lib/map-points";

/*
 * Update 37: map of listings (OpenStreetMap map tiles + Leaflet).
 * Leaflet is loaded in the visitor's browser from unpkg, so nothing needs
 * to be installed in the project.
 *
 * Privacy rules:
 * - Only listings that already have map coordinates get a pin.
 * - Coaches and other individual professionals never get a pin (they may
 *   work from home). The page passing points must leave them out too.
 * - Nothing about children is ever shown.
 */


/* Minimal shapes of the Leaflet parts we use. */
type LeafletLayer = { addTo: (target: unknown) => LeafletLayer; bindPopup: (content: HTMLElement) => LeafletLayer };
type LeafletMap = {
  setView: (centre: [number, number], zoom: number) => LeafletMap;
  fitBounds: (bounds: [number, number][], options?: Record<string, unknown>) => void;
  remove: () => void;
};
type Leaflet = {
  map: (element: HTMLElement, options?: Record<string, unknown>) => LeafletMap;
  tileLayer: (url: string, options: Record<string, unknown>) => LeafletLayer;
  circleMarker: (at: [number, number], options: Record<string, unknown>) => LeafletLayer;
  layerGroup: () => LeafletLayer & { clearLayers: () => void };
};

const LEAFLET_VERSION = "1.9.4";
const statusColour = { VERIFIED: "#16a34a", CLAIMED: "#0284c7", UNCLAIMED: "#FF8A36" };
const statusLabel = { VERIFIED: "Verified", CLAIMED: "Claimed", UNCLAIMED: "Unclaimed" };

let leafletPromise: Promise<Leaflet> | null = null;

function loadLeaflet(): Promise<Leaflet> {
  const existing = (window as unknown as { L?: Leaflet }).L;
  if (existing) return Promise.resolve(existing);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css`;
    css.crossOrigin = "";
    document.head.appendChild(css);
    const script = document.createElement("script");
    script.src = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js`;
    script.crossOrigin = "";
    script.async = true;
    script.onload = () => {
      const L = (window as unknown as { L?: Leaflet }).L;
      if (L) resolve(L);
      else reject(new Error("Map library did not load"));
    };
    script.onerror = () => {
      leafletPromise = null;
      reject(new Error("Map library did not load"));
    };
    document.body.appendChild(script);
  });
  return leafletPromise;
}

/* The popup is built from page elements, never from HTML text, so names are always shown safely. */
function popupFor(point: MapPoint) {
  const box = document.createElement("div");
  box.style.minWidth = "180px";
  box.style.fontFamily = "inherit";
  const kind = document.createElement("div");
  kind.textContent = `${point.kind} · ${statusLabel[point.status]}`;
  kind.style.cssText = "font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.04em";
  const name = document.createElement("div");
  name.textContent = point.name;
  name.style.cssText = "margin-top:4px;font-size:14px;font-weight:800;color:#101B2D";
  const place = document.createElement("div");
  place.textContent = point.place;
  place.style.cssText = "margin-top:2px;font-size:12px;color:#475569";
  const link = document.createElement("a");
  link.href = `/directory/${point.slug}`;
  link.textContent = "View details →";
  link.style.cssText = "display:inline-block;margin-top:8px;font-size:13px;font-weight:700;color:#047857";
  box.append(kind, name, place, link);
  return box;
}

export default function ListingMap({ points, height = 520 }: { points: MapPoint[]; height?: number }) {
  const element = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<(LeafletLayer & { clearLayers: () => void }) | null>(null);
  const [failed, setFailed] = useState(false);
  const [readyTick, setReadyTick] = useState(0);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !element.current || mapRef.current) return;
        const map = L.map(element.current, { scrollWheelZoom: false }).setView([7.87, 80.77], 7);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 18,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (ODbL)',
        }).addTo(map);
        mapRef.current = map;
        layerRef.current = L.layerGroup().addTo(map) as LeafletLayer & { clearLayers: () => void };
        setReadyTick((tick) => tick + 1);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Draw the pins whenever the list changes.
  useEffect(() => {
    const L = (window as unknown as { L?: Leaflet }).L;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();
    for (const point of points) {
      L.circleMarker([point.lat, point.lng], {
        radius: 7,
        color: "#101B2D",
        weight: 2,
        fillColor: statusColour[point.status],
        fillOpacity: 0.95,
      })
        .bindPopup(popupFor(point))
        .addTo(layer);
    }
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 14);
    } else if (points.length > 1) {
      map.fitBounds(
        points.map((point) => [point.lat, point.lng] as [number, number]),
        { padding: [30, 30], maxZoom: 14 },
      );
    }
  }, [points, readyTick]);

  return (
    <div>
      <div className="relative isolate overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-sm">
        <div ref={element} style={{ height }} className="z-0 w-full" aria-label="Map of listings" role="region" />
        {failed && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100 p-6 text-center text-sm text-slate-600">
            The map could not load. Check your internet connection and refresh the page.
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
        {(Object.keys(statusLabel) as MapPoint["status"][]).map((status) => (
          <span key={status} className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-[#101B2D]" style={{ background: statusColour[status] }} aria-hidden="true" />
            {statusLabel[status]}
          </span>
        ))}
        <span className="text-slate-500">
          Only places with a known location are shown. Coaches and other individuals are never pinned.
        </span>
      </div>
    </div>
  );
}
