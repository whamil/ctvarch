export const motionConfig = {
  corporate: {
    duration: 250,
    easing: 'easeOut',
    overshoot: 0,
  },
  stagger: {
    container: {
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: {
          staggerChildren: 0.05,
          delayChildren: 0.1,
        },
      },
    },
    item: {
      hidden: { opacity: 0, y: 12 },
      visible: {
        opacity: 1,
        y: 0,
        transition: {
          duration: 0.25,
          ease: 'easeOut',
        },
      },
    },
  },
} as const;

export type MotionConfig = typeof motionConfig;
