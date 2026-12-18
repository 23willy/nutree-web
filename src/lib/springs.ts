// Fluid Functionalism - https://www.fluidfunctionalism.com by Micka Touillaud
// Motion tokens: enter = spring, `.exit` = shorter tween. Bigger things move slower; never hand-write a duration.
export const spring = {
  fast: {
    type: "spring" as const,
    duration: 0.08,
    bounce: 0,
    exit: { duration: 0.06 },
  },
  // no overshoot: for things that must land exactly (dropdowns, tabs, drawers)
  moderate: {
    type: "spring" as const,
    duration: 0.16,
    bounce: 0,
    exit: { duration: 0.12 },
  },
  slow: {
    type: "spring" as const,
    duration: 0.24,
    bounce: 0.12,
    exit: { duration: 0.16 },
  },
} as const;

// force-unmount fallback for exit animations a background tab may stall: exit duration + 100ms
export const exitFallbackMs = (tier: { exit: { duration: number } }) =>
  Math.round(tier.exit.duration * 1000) + 100;
