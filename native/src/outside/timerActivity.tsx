import type { TimerActivities } from '../lib/lockScreenTimers'

/** Only iPhones have Live Activities: see timerActivity.ios.tsx. */
export const timerActivities: TimerActivities | null = null

export const onTimerButton: (listener: (target: string) => void) => void = () => {}
