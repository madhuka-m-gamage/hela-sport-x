/*
 * Update 55: short phone vibrations for hits, goals and fouls.
 * Only on phones that support it (most Android phones; iPhone Safari does not).
 * Can be switched off in the Arena top bar; remembered on this device.
 */

const KEY = "helasportx-vibrate-off-v1";

export function isVibrateOff() {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setVibrateOff(off: boolean) {
  try {
    window.localStorage.setItem(KEY, off ? "1" : "0");
  } catch {
    /* storage blocked */
  }
}

export function canVibrate() {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

/** buzz(20) = tiny tap, buzz([30, 40, 30]) = double buzz. */
export function buzz(pattern: number | number[]) {
  if (!canVibrate() || isVibrateOff()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* not allowed */
  }
}
