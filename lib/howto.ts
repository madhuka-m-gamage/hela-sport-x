import type { HowTo } from "../components/how-to-play";

/* Update 55: the "How to play" cards for every game (3 short steps each). */

export const HOWTO: Record<string, HowTo> = {
  javelin: {
    id: "javelin",
    title: "Javelin",
    steps: [
      { icon: "⚙️", text: "Choose the controls under the game: One tap (easiest), Simple, Classic or Pro." },
      { icon: "🏃", text: "Tap Start. In One tap mode the athlete runs by himself: tap ONCE when the screen glows green." },
      { icon: "🚩", text: "Throw close to the white line, but never over it, or it is a foul." },
    ],
    tip: "Best angle 34 to 42 degrees (green zone 31 to 44) with high power.",
  },
  standing: {
    id: "standing",
    title: "Standing throw",
    steps: [
      { icon: "👆", text: "Tap to aim. Then the power and angle go up and down." },
      { icon: "🟩", text: "Tap again when the power is high and the angle is green." },
      { icon: "⭐", text: "Reach the target to win stars and coins, and unlock the next level." },
    ],
  },
  sprint: {
    id: "sprint",
    title: "100 m sprint",
    steps: [
      { icon: "⏳", text: "Wait for GO. Moving early is a false start." },
      { icon: "👟", text: "Tap LEFT and RIGHT one after the other, as fast as you can." },
      { icon: "🏁", text: "Race to the finish and beat your best time." },
    ],
  },
  hurdles: {
    id: "hurdles",
    title: "110 m hurdles",
    steps: [
      { icon: "👟", text: "Tap LEFT and RIGHT one after the other to run." },
      { icon: "🚧", text: "Press JUMP just before each of the 10 hurdles." },
      { icon: "⚠️", text: "Hitting a hurdle slows you down a lot." },
    ],
  },
  longjump: {
    id: "longjump",
    title: "Long jump",
    steps: [
      { icon: "🏃", text: "The athlete runs by himself. Watch the white board." },
      { icon: "👆", text: "One tap: in the GREEN zone before the board, tap once when the moving angle is green (about 20 degrees)." },
      { icon: "✋", text: "Hold mode: in the green zone PRESS, keep holding while the angle rises, LET GO at about 20 degrees." },
    ],
    tip: "Past the line is a foul. Too early loses distance.",
  },
  agility: {
    id: "agility",
    title: "Agility run",
    steps: [
      { icon: "🔼", text: "Swipe up or down (or use the buttons) to change lane." },
      { icon: "🟧", text: "Orange cones: change lane. White hurdles: tap to JUMP." },
      { icon: "❤️", text: "3 hits and the run ends. The speed keeps rising." },
    ],
  },
  pitch: {
    id: "pitch",
    title: "Pitch speed",
    steps: [
      { icon: "💪", text: "Tap 1 sets the speed." },
      { icon: "🎯", text: "Tap 2 aims. Hit the strike zone." },
      { icon: "⚾", text: "Only strikes count. Chase 170 km/h." },
    ],
  },
  cricket: {
    id: "cricket",
    title: "Longest six",
    steps: [
      { icon: "🏏", text: "You bat one over: 6 balls." },
      { icon: "👆", text: "Tap SWING when the ball reaches your bat." },
      { icon: "🚀", text: "Perfect timing hits it furthest, over the rope." },
    ],
  },
  football: {
    id: "football",
    title: "Penalty shootout",
    steps: [
      { icon: "↔️", text: "Tap 1 stops the left-right marker." },
      { icon: "↕️", text: "Tap 2 sets the height, tap 3 the power." },
      { icon: "🧤", text: "5 shots. Corners are hard to save, but do not miss the goal!" },
    ],
  },
  basketball: {
    id: "basketball",
    title: "Basketball shots",
    steps: [
      { icon: "👇", text: "PRESS AND HOLD the button: the power bar fills up." },
      { icon: "🟩", text: "LET GO when the marker is in the green zone." },
      { icon: "🔥", text: "60 seconds. 3 in a row puts you on fire: +1 bonus point per basket." },
    ],
    tip: "3-point spots have a smaller green zone.",
  },
  rugby: {
    id: "rugby",
    title: "Rugby goal kick",
    steps: [
      { icon: "➡️", text: "Tap to stop the aim arrow. Look at the wind arrow and aim against it." },
      { icon: "💪", text: "Tap again to set the power. Further kicks need more power." },
      { icon: "🏉", text: "Between the posts and over the bar is a goal. Longer kicks score more." },
    ],
  },
  darts: {
    id: "darts",
    title: "Darts",
    steps: [
      { icon: "👆", text: "Touch the board and slide your finger to aim. The cross shows where you aim." },
      { icon: "🎯", text: "The aim wobbles a little. Let go to throw." },
      { icon: "🔢", text: "301: count down to exactly 0. Around the clock: hit 1 to 20 in order." },
    ],
    tip: "Outer ring = double, middle ring = triple. The bull's-eye is 50.",
  },
  reaction: {
    id: "reaction",
    title: "Reaction start",
    steps: [
      { icon: "🧘", text: "\"On your marks\", then \"Set\". Keep still." },
      { icon: "🔫", text: "Tap the big area the moment the gun goes BANG." },
      { icon: "⚡", text: "5 starts. Under 0.100 s counts as a false start, like in real athletics." },
    ],
  },
  daam: {
    id: "daam",
    title: "Daam",
    steps: [
      { icon: "👆", text: "Tap one of your pieces, then tap a green square to move." },
      { icon: "⚔️", text: "Jump over a piece to take it. If you can take, you must." },
      { icon: "👑", text: "Reach the far side to become a king. Kings move any distance." },
    ],
  },
  memory: {
    id: "memory",
    title: "Sports memory",
    steps: [
      { icon: "🃏", text: "Pairs: turn two cards, find all the matching sports." },
      { icon: "🔁", text: "Sequence: watch the pattern, then tap it back. It grows each round." },
      { icon: "⚽", text: "Field positions: remember where the players stood, then tap the spots." },
    ],
  },
};
