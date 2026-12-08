"use client";

import { useMemo } from "react";
import { RUNWAY } from "../lib/javelin-physics";
import type { Look } from "../lib/game-career";

/*
 * Update 44: the javelin stadium, drawn in SVG.
 * World units are metres. The camera (camLeft) scrolls the field so the
 * athlete, then the javelin, stays in view. Stands and lights move slower
 * (parallax), which makes it feel like a TV camera following the throw.
 */

export const S = 12; // pixels per metre
export const VIEW_W = 1000;
export const VIEW_W_COMPACT = 600; // Update 44f: phones get a closer camera
export const VIEW_H = 440;
const GROUND = 384; // y of the ground line
const WORLD_MIN = -RUNWAY - 45;
const WORLD_MAX = 128; // Update 55b: room for career throws up to 120 m

export type Marker = { m: number; label: string; color: string; dashed?: boolean };

export type StageProps = {
  camLeft: number; // metre shown at the left edge
  athleteX: number;
  pose: "stand" | "run" | "cross" | "throw" | "done" | "foul";
  stride: number; // grows while running, drives the legs
  javelin: { x: number; y: number; rot: number; held: boolean; flat: boolean; landed: boolean } | null;
  markers: Marker[];
  cheer: boolean;
  foulFlag: boolean;
  landingPuff: number | null; // metres, sand puff where it landed
  throwZone: [number, number] | null; // metres, highlighted part of the runway
  compact?: boolean; // phone screen: closer camera, bigger athlete, lower stands
  look?: Look; // Update 47a: avatar colours chosen in career mode
  plantZone?: { perfect: [number, number]; good: [number, number] } | null; // Update 47d-2: career plant ring
};

const DEFAULT_LOOK: Look = { vest: "#FF8A36", stripe: "#facc15", shorts: "#7c2d12", skin: "#8d5524" };

const yOf = (h: number) => GROUND - h * S;

function Athlete({ x, pose, stride, k, look = DEFAULT_LOOK }: { x: number; pose: StageProps["pose"]; stride: number; k: number; look?: Look }) {
  const px = x * S;
  const swing = Math.sin(stride);
  const running = pose === "run" || pose === "cross";
  const leg1 = running ? swing * 16 : pose === "throw" ? 14 : 4;
  const leg2 = running ? -swing * 16 : pose === "throw" ? -12 : -4;
  const lean = pose === "throw" ? 14 : pose === "cross" ? -10 : running ? 8 : 0;
  return (
    <g transform={`translate(${px} ${GROUND}) scale(${k}) rotate(${lean} 0 -30)`} strokeLinecap="round" strokeLinejoin="round">
      {/* legs */}
      <path d={`M0 -34 L${leg1 * 0.6} -17 L${leg1} 0`} stroke="#1e293b" strokeWidth="7" fill="none" />
      <path d={`M0 -34 L${leg2 * 0.6} -17 L${leg2} 0`} stroke="#0f172a" strokeWidth="7" fill="none" />
      {/* shorts and vest (Sri Lanka-ish colours, original design) */}
      <rect x="-7" y="-40" width="14" height="10" rx="3" fill={look.shorts} />
      <rect x="-7.5" y="-64" width="15" height="26" rx="5" fill={look.vest} />
      <rect x="-7.5" y="-56" width="15" height="4" fill={look.stripe} />
      {/* head */}
      <circle cx="1" cy="-72" r="7" fill={look.skin} />
      <path d="M-6 -75 Q1 -84 8 -75" stroke="#111827" strokeWidth="3" fill="none" />
      {/* arms */}
      {pose === "throw" || pose === "done" ? (
        <>
          <path d="M0 -60 L16 -70 L26 -82" stroke={look.skin} strokeWidth="5" fill="none" />
          <path d="M0 -58 L-12 -50 L-18 -42" stroke={look.skin} strokeWidth="5" fill="none" />
        </>
      ) : pose === "foul" ? (
        <>
          <path d="M0 -60 L-10 -74" stroke={look.skin} strokeWidth="5" fill="none" />
          <path d="M0 -60 L10 -74" stroke={look.skin} strokeWidth="5" fill="none" />
        </>
      ) : (
        <>
          <path d="M0 -60 L-12 -64 L-18 -72" stroke={look.skin} strokeWidth="5" fill="none" />
          <path d={`M0 -58 L${8 + swing * 6} -48 L${14 + swing * 8} -42`} stroke={look.skin} strokeWidth="5" fill="none" />
        </>
      )}
    </g>
  );
}

function Javelin({ x, y, rot, held, landed, k }: { x: number; y: number; rot: number; held: boolean; landed: boolean; k: number }) {
  // Drawn longer than real (2.6 m) so it reads well on a phone.
  const len = 58 * k;
  const px = x * S;
  const py = held ? GROUND - 74 * k : yOf(y);
  const angle = held ? -12 : -rot;
  const sink = landed ? 7 : 0;
  return (
    <g transform={`translate(${px} ${py + sink}) rotate(${angle})`}>
      <line x1={-len * 0.62} y1="0" x2={len * 0.38} y2="0" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
      <line x1={-len * 0.08} y1="0" x2={len * 0.08} y2="0" stroke="#FF8A36" strokeWidth="5" strokeLinecap="round" />
      <path d={`M${len * 0.38} -2 L${len * 0.5} 0 L${len * 0.38} 2 Z`} fill="#94a3b8" />
    </g>
  );
}

function crowdFor(rows: number, top: number) {
  const dots = [];
  const colours = ["#FF8A36", "#f8fafc", "#4ade80", "#facc15", "#60a5fa", "#f472b6", "#a78bfa", "#fca5a5"];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let row = 0; row < rows; row += 1) {
    for (let i = 0; i < 260; i += 1) {
      const x = -700 + i * 9 + (row % 2) * 4.5 + rnd() * 3;
      const y = top + row * 13;
      dots.push(<circle key={`${row}-${i}`} className="jv-fan" style={{ animationDelay: `${(rnd() * 0.6).toFixed(2)}s` }} cx={x} cy={y} r={3.4} fill={colours[Math.floor(rnd() * colours.length)]} />);
    }
  }
  return dots;
}

export default function JavelinStage(p: StageProps) {
  const offset = -p.camLeft * S;

  // Static layers are built once; React then skips them on every frame.
  const crowdFull = useMemo(() => crowdFor(5, 236), []);
  const crowdCompact = useMemo(() => crowdFor(3, 262), []);
  const compact = Boolean(p.compact);
  const k = compact ? 1.4 : 1;
  const standsTop = compact ? 252 : 222;

  const towers = useMemo(
    () =>
      [-550, -150, 250, 650, 1050, 1450].map((x) => (
        <g key={x}>
          <rect x={x} y="70" width="8" height="160" fill="#1e293b" />
          <rect x={x - 26} y="52" width="60" height="22" rx="4" fill="#334155" />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={x - 16 + i * 13} cy="63" r="5" fill="#fef9c3" />
          ))}
          <path d={`M${x - 26} 74 L${x - 140} 380 L${x + 170} 380 L${x + 34} 74 Z`} fill="url(#jv-beam)" />
        </g>
      )),
    [],
  );

  const boards = useMemo(() => {
    const items = [];
    for (let m = 10; m <= 120; m += 10) {
      items.push(
        <g key={m} transform={`translate(${m * S} ${GROUND})`}>
          <line x1="0" y1="0" x2="0" y2="26" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="2" />
          <rect x="-17" y="28" width="34" height="18" rx="3" fill="#0f172a" fillOpacity="0.8" />
          <text x="0" y="42" textAnchor="middle" fontSize="14" fontWeight="800" fill="#ffffff">{m}</text>
        </g>,
      );
    }
    return items;
  }, []);

  const stripes = useMemo(() => {
    const items = [];
    for (let m = 0; m < WORLD_MAX; m += 10) items.push(<rect key={m} x={m * S} y={GROUND} width={5 * S} height={VIEW_H - GROUND} fill="#ffffff" opacity="0.05" />);
    return items;
  }, []);

  return (
    <svg viewBox={`0 0 ${compact ? VIEW_W_COMPACT : VIEW_W} ${VIEW_H}`} preserveAspectRatio="xMidYMax slice" className="block h-full w-full touch-none" aria-hidden="true">
      <defs>
        <linearGradient id="jv-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1324" />
          <stop offset="0.6" stopColor="#16294a" />
          <stop offset="1" stopColor="#24456b" />
        </linearGradient>
        <linearGradient id="jv-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fef9c3" stopOpacity="0.16" />
          <stop offset="1" stopColor="#fef9c3" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="jv-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f8a43" />
          <stop offset="1" stopColor="#1f5f2e" />
        </linearGradient>
        <style>{`
          .jv-fan { transform-box: fill-box; }
          .jv-cheer .jv-fan { animation: jvjump 0.45s ease-in-out infinite alternate; }
          @keyframes jvjump { from { transform: translateY(0); } to { transform: translateY(-5px); } }
          @media (prefers-reduced-motion: reduce) { .jv-cheer .jv-fan { animation: none; } }
        `}</style>
      </defs>
      <rect width={VIEW_W} height={VIEW_H} fill="url(#jv-sky)" />


      {/* far layer: floodlights */}
      <g transform={`translate(${offset * 0.25} 0)`}>{towers}</g>

      {/* middle layer: stands and crowd */}
      <g transform={`translate(${offset * 0.5} 0)`} className={p.cheer ? "jv-cheer" : undefined}>
        <rect x="-900" y={standsTop} width="3700" height={300 - standsTop} fill="#111c30" />
        <rect x="-900" y="296" width="3700" height="8" fill="#FF8A36" opacity="0.9" />
        <text x="420" y="320" fontSize="13" fontWeight="900" fill="#ffffff" opacity="0.18" letterSpacing="6">HELASPORTX STADIUM</text>
        <text x="1400" y="320" fontSize="13" fontWeight="900" fill="#ffffff" opacity="0.18" letterSpacing="6">HELASPORTX STADIUM</text>
        {compact ? crowdCompact : crowdFull}
      </g>

      {/* field layer (moves with the camera) */}
      <g transform={`translate(${offset} 0)`}>
        <rect x={WORLD_MIN * S - 200} y={GROUND} width={(WORLD_MAX - WORLD_MIN) * S + 400} height={VIEW_H - GROUND} fill="url(#jv-grass)" />
        {stripes}
        {/* runway */}
        <rect x={-RUNWAY * S - 60} y={GROUND - 2} width={RUNWAY * S + 60} height="12" fill="#c2603b" />
        {p.throwZone && <rect x={p.throwZone[0] * S} y={GROUND - 2} width={(p.throwZone[1] - p.throwZone[0]) * S} height="12" fill="#facc15" opacity="0.45" />}
        {/* Update 47d-2: plant ring (career): release here for a bonus */}
        {p.plantZone && (
          <g>
            <rect x={p.plantZone.good[0] * S} y={GROUND - 2} width={(p.plantZone.good[1] - p.plantZone.good[0]) * S} height="12" fill="#86efac" opacity="0.55" />
            <rect x={p.plantZone.perfect[0] * S} y={GROUND - 2} width={(p.plantZone.perfect[1] - p.plantZone.perfect[0]) * S} height="12" fill="#22c55e" opacity="0.9" />
            <ellipse cx={((p.plantZone.perfect[0] + p.plantZone.perfect[1]) / 2) * S} cy={GROUND + 4} rx={((p.plantZone.perfect[1] - p.plantZone.perfect[0]) / 2) * S + 4} ry="9" fill="none" stroke="#4ade80" strokeWidth="3">
              <animate attributeName="opacity" values="1;0.25;1" dur="0.9s" repeatCount="indefinite" />
            </ellipse>
            <text x={p.plantZone.good[0] * S} y={GROUND + 30} fontSize="11" fontWeight="800" fill="#4ade80">PLANT</text>
          </g>
        )}
        {/* foul line / arc */}
        <rect x="-3" y={GROUND - 4} width="6" height="22" fill="#ffffff" />
        <text x="6" y={GROUND + 32} fontSize="11" fontWeight="800" fill="#ffffff" opacity="0.8">FOUL LINE</text>
        {boards}

        {p.markers.map((mk, i) => {
          const lift = (i % 3) * 26; // stagger labels so close marks do not overlap
          return (
            <g key={mk.label} transform={`translate(${mk.m * S} 0)`}>
              <line x1="0" y1={GROUND - 70 - lift} x2="0" y2={GROUND + 8} stroke={mk.color} strokeWidth="3" strokeDasharray={mk.dashed ? "5 5" : undefined} />
              <rect x="-2" y={GROUND - 94 - lift} width={Math.max(60, mk.label.length * 7.6)} height="22" rx="4" fill={mk.color} />
              <text x="4" y={GROUND - 78 - lift} fontSize="13" fontWeight="800" fill="#0f172a">{mk.label}</text>
            </g>
          );
        })}

        {p.foulFlag && (
          <g transform={`translate(${18} ${GROUND})`}>
            <line x1="0" y1="0" x2="0" y2="-80" stroke="#e2e8f0" strokeWidth="3" />
            <path d="M0 -80 L34 -72 L0 -62 Z" fill="#ef4444" />
          </g>
        )}

        {p.landingPuff !== null && (
          <g transform={`translate(${p.landingPuff * S} ${GROUND})`} opacity="0.85">
            <ellipse cx="0" cy="2" rx="22" ry="6" fill="#8b6b43" opacity="0.6" />
            <circle cx="-10" cy="-4" r="5" fill="#d6c3a1" opacity="0.6" />
            <circle cx="8" cy="-6" r="6" fill="#d6c3a1" opacity="0.5" />
          </g>
        )}

        <Athlete x={p.athleteX} pose={p.pose} stride={p.stride} k={k} look={p.look} />
        {p.javelin && (
          <Javelin
            x={p.javelin.held ? p.athleteX + 0.4 : p.javelin.x}
            y={p.javelin.y}
            rot={p.javelin.rot}
            held={p.javelin.held}
            landed={p.javelin.landed && !p.javelin.flat}
            k={k}
          />
        )}
      </g>
    </svg>
  );
}
