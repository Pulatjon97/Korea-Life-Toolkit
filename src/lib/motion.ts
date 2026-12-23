/** True when the device asks for less movement. Everything still works, it just doesn't move. */
export const prefersStill = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
