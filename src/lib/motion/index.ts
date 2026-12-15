/**
 * Shared motion config. Purposeful, 150–400ms, ease-out/spring.
 * Every consumer must also respect prefers-reduced-motion:
 * use `useReducedMotion` from motion/react and swap to `fadeOnly`.
 */
export const easeOut = [0.22, 1, 0.36, 1] as const;

export const durations = {
  fast: 0.15,
  base: 0.25,
  slow: 0.4,
} as const;

export const spring = {
  type: "spring",
  stiffness: 320,
  damping: 30,
  mass: 0.9,
} as const;

export const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: durations.base, ease: easeOut } },
};

export const fadeOnly = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: durations.fast } },
};

export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
