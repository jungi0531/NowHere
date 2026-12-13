export function tickle() {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(10);
  } catch {
    // Some browsers expose vibrate and still refuse the call.
  }
}
