/*
 * Update 57: shared drawn art for the Arena mini games (original drawings, no photos).
 * <Athlete> is a proper drawn athlete (skin, vest, shorts, shoes, hair) in different poses,
 * used instead of the old stick figures. <Crowd> and <Floodlights> make the venues feel alive.
 * Pure SVG pieces: use them inside an <svg>.
 */

import type { ReactNode } from "react";

type P = [number, number];
type Limb = [P, P]; // [knee or elbow, foot or hand]
export type Pose = { hip: P; shoulder: P; head: P; legF: Limb; legB: Limb; armF: Limb; armB: Limb };

export type PoseName = "stand" | "run1" | "run2" | "air" | "land" | "hurdle" | "shoot" | "kick" | "dive" | "bat" | "throw";

const POSES: Record<PoseName, Pose> = {
  stand: { hip: [0, -30], shoulder: [1, -54], head: [2, -64], legF: [[3, -15], [4, 0]], legB: [[-2, -15], [-4, 0]], armF: [[5, -42], [6, -31]], armB: [[-3, -42], [-4, -31]] },
  run1: { hip: [0, -31], shoulder: [5, -54], head: [8, -64], legF: [[12, -20], [8, -2]], legB: [[-6, -17], [-18, -10]], armF: [[-4, -44], [2, -36]], armB: [[14, -46], [18, -56]] },
  run2: { hip: [0, -31], shoulder: [5, -54], head: [8, -64], legF: [[-6, -17], [-18, -10]], legB: [[12, -20], [8, -2]], armF: [[14, -46], [18, -56]], armB: [[-4, -44], [2, -36]] },
  air: { hip: [0, -30], shoulder: [-4, -52], head: [-2, -63], legF: [[16, -38], [30, -32]], legB: [[14, -34], [28, -26]], armF: [[10, -62], [20, -70]], armB: [[-12, -60], [-4, -72]] },
  land: { hip: [-4, -16], shoulder: [6, -36], head: [10, -46], legF: [[10, -12], [22, -2]], legB: [[8, -8], [20, 0]], armF: [[18, -30], [28, -22]], armB: [[16, -32], [26, -26]] },
  hurdle: { hip: [0, -34], shoulder: [9, -55], head: [13, -64], legF: [[16, -34], [32, -30]], legB: [[-10, -30], [-6, -42]], armF: [[18, -48], [28, -44]], armB: [[-4, -46], [-12, -40]] },
  shoot: { hip: [0, -30], shoulder: [1, -54], head: [2, -64], legF: [[4, -15], [5, 0]], legB: [[-3, -15], [-5, 0]], armF: [[10, -64], [12, -78]], armB: [[4, -66], [8, -80]] },
  kick: { hip: [0, -31], shoulder: [-4, -54], head: [-4, -64], legF: [[14, -24], [26, -30]], legB: [[-2, -15], [-4, 0]], armF: [[-14, -46], [-22, -40]], armB: [[10, -46], [18, -42]] },
  dive: { hip: [0, -30], shoulder: [0, -54], head: [0, -64], legF: [[8, -15], [14, 0]], legB: [[-8, -15], [-14, 0]], armF: [[16, -60], [26, -70]], armB: [[-16, -60], [-26, -70]] },
  bat: { hip: [0, -28], shoulder: [-2, -50], head: [0, -60], legF: [[8, -14], [12, 0]], legB: [[-6, -14], [-10, 0]], armF: [[8, -42], [14, -38]], armB: [[4, -42], [12, -40]] },
  throw: { hip: [0, -31], shoulder: [-3, -54], head: [-2, -64], legF: [[10, -16], [16, 0]], legB: [[-8, -14], [-16, -2]], armF: [[10, -44], [18, -40]], armB: [[-14, -60], [-22, -70]] },
};

export type Kit = { vest: string; shorts?: string; skin?: string; hair?: string; shoes?: string };

const line = (a: P, b: P) => `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`;
const limb = (from: P, l: Limb) => `M${from[0]} ${from[1]} L${l[0][0]} ${l[0][1]} L${l[1][0]} ${l[1][1]}`;

/** A drawn athlete standing on (x, y) = between the feet. scale 1 = about 72 px tall. */
export function Athlete({
  x,
  y,
  pose = "stand",
  kit = { vest: "#FF8A36" },
  scale = 1,
  flip = false,
  shadow = true,
  shadowY,
  children,
}: {
  x: number;
  y: number;
  pose?: PoseName;
  kit?: Kit;
  scale?: number;
  flip?: boolean;
  shadow?: boolean;
  shadowY?: number; // ground level for the shadow when the athlete is in the air (in the same units as y)
  children?: ReactNode; // extra things held in the front hand (bat, ball), drawn in athlete space
}) {
  const p = POSES[pose];
  const skin = kit.skin ?? "#8d5524";
  const skinDark = kit.skin ? kit.skin : "#6f4220";
  const shorts = kit.shorts ?? "#101B2D";
  const shoes = kit.shoes ?? "#f8fafc";
  const hair = kit.hair ?? "#1f2937";
  const sx = flip ? -scale : scale;
  const lift = shadowY !== undefined ? (shadowY - y) / scale : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${sx} ${scale})`}>
      {shadow && <ellipse cx="0" cy={lift + 1} rx="17" ry="4" fill="#000" opacity="0.22" />}
      <g strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* back limbs (darker) */}
        <path d={limb(p.hip, p.legB)} stroke={skinDark} strokeWidth="7.5" />
        <circle cx={p.legB[1][0]} cy={p.legB[1][1]} r="3.6" fill={shoes} />
        <path d={limb(p.shoulder, p.armB)} stroke={skinDark} strokeWidth="6" />
        {/* shorts */}
        <path d={line(p.hip, [p.hip[0] + (p.legB[0][0] - p.hip[0]) * 0.45, p.hip[1] + (p.legB[0][1] - p.hip[1]) * 0.45])} stroke={shorts} strokeWidth="11" />
        {/* body (vest) */}
        <path d={line(p.shoulder, p.hip)} stroke={kit.vest} strokeWidth="14" />
        {/* front limbs (shorts drawn over the top of the leg) */}
        <path d={limb(p.hip, p.legF)} stroke={skin} strokeWidth="7.5" />
        <circle cx={p.legF[1][0]} cy={p.legF[1][1]} r="3.8" fill={shoes} />
        <path d={line(p.hip, [p.hip[0] + (p.legF[0][0] - p.hip[0]) * 0.45, p.hip[1] + (p.legF[0][1] - p.hip[1]) * 0.45])} stroke={shorts} strokeWidth="11" />
        <path d={limb(p.shoulder, p.armF)} stroke={skin} strokeWidth="6" />
        {/* neck + head */}
        <path d={line(p.shoulder, p.head)} stroke={skin} strokeWidth="5" />
      </g>
      <circle cx={p.head[0]} cy={p.head[1]} r="8" fill={skin} />
      <path d={`M${p.head[0] - 8} ${p.head[1] - 1} Q${p.head[0]} ${p.head[1] - 13} ${p.head[0] + 8} ${p.head[1] - 2}`} fill={hair} />
      {children && <g transform={`translate(${p.armF[1][0]} ${p.armF[1][1]})`}>{children}</g>}
    </g>
  );
}

/** Rows of coloured dots for a crowd, from x0 to x1, starting at y. */
export function Crowd({ x0 = 0, x1 = 1000, y = 60, rows = 4, gap = 14, opacity = 0.75, shift = 0 }: { x0?: number; x1?: number; y?: number; rows?: number; gap?: number; opacity?: number; shift?: number }) {
  const colours = ["#f97316", "#fde047", "#38bdf8", "#f472b6", "#e2e8f0", "#4ade80", "#a78bfa"];
  const per = Math.ceil((x1 - x0) / 22) + 2;
  return (
    <g opacity={opacity}>
      <rect x={x0} y={y - 10} width={x1 - x0} height={rows * gap + 12} fill="#0f172a" opacity="0.5" />
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: per }, (_, c) => {
          const cx = x0 + ((c * 22 + (r % 2) * 11 - (shift % 22) + 44) % (x1 - x0 + 22)) - 11;
          return <circle key={`${r}-${c}`} cx={cx} cy={y + r * gap} r="5" fill={colours[(r * 5 + c * 3) % colours.length]} />;
        }),
      )}
    </g>
  );
}

/** Two stadium floodlights with soft beams. */
export function Floodlights({ xs = [110, 890], top = 10, bottom = 150 }: { xs?: number[]; top?: number; bottom?: number }) {
  return (
    <g>
      {xs.map((fx) => (
        <g key={fx}>
          <polygon points={`${fx - 70},${bottom} ${fx + 70},${bottom} ${fx + 16},${top + 8} ${fx - 16},${top + 8}`} fill="#fef9c3" opacity="0.05" />
          <rect x={fx - 18} y={top} width="36" height="12" rx="3" fill="#fef9c3" />
          <rect x={fx - 2} y={top + 12} width="4" height={bottom - top - 12} fill="#475569" opacity="0.6" />
        </g>
      ))}
    </g>
  );
}
