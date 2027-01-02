// Cooking timers: what one is, and how its time reads. Each app runs and rings them its
// own way (src/lib/timers.ts, native/src/lib/timers.ts).

/** Counts down to a fixed end time, so it stays right while the app is in the background. */
export interface Timer {
    id: string
    /** Identifies what started it, so tapping the same time twice doesn't double up. */
    key: string
    /** Short label, e.g. "step 3 · 25 min". */
    label: string
    /** Where it came from, e.g. the recipe name. */
    detail: string
    /** The recipe it belongs to; tapping the alert opens it. */
    recipeId?: number
    endsAt: number
    done: boolean
    /** Set while paused: the time that was left. `endsAt` is stale until resumed. */
    pausedRemainingMs?: number | null
}

/** Timers that ended longer ago than this aren't restored on load. */
const FORGET_AFTER_MS = 60 * 60 * 1000
/** The last minute, when a timer turns coral. */
export const ENDING_MS = 60_000

/** Paused timers don't count down, ring or alert. */
export function isPaused(t: Timer): boolean {
    return t.pausedRemainingMs != null
}

/** Running: not finished and not paused. */
export function isRunning(t: Timer): boolean {
    return !t.done && !isPaused(t)
}

/** Time left now: the frozen remainder while paused. */
export function remainingMs(t: Timer, now = Date.now()): number {
    return isPaused(t) ? t.pausedRemainingMs! : t.endsAt - now
}

/** Reads saved timers back, without the ones that ended long ago. */
export function restoreTimers(saved: string | null, now = Date.now()): Timer[] {
    try {
        const timers = JSON.parse(saved ?? '[]') as Timer[]
        // Paused timers stay however long ago their stale end time was.
        return Array.isArray(timers)
            ? timers.filter((t) => t && (isPaused(t) || t.endsAt > now - FORGET_AFTER_MS))
            : []
    } catch {
        return []
    }
}

/** With a minute more: a finished timer runs again for that minute (also one that ended
 *  while the app wasn't looking), and a paused one keeps it for when it resumes. */
export function withMinuteMore(t: Timer, now = Date.now()): Timer {
    if (isPaused(t)) return { ...t, pausedRemainingMs: t.pausedRemainingMs! + 60_000 }
    if (t.done || t.endsAt <= now) return { ...t, done: false, endsAt: now + 60_000 }
    return { ...t, endsAt: t.endsAt + 60_000 }
}

export function pausedAt(t: Timer, now = Date.now()): Timer {
    return { ...t, pausedRemainingMs: Math.max(0, t.endsAt - now) }
}

/** Carries on from the time that was left. */
export function resumedAt(t: Timer, now = Date.now()): Timer {
    return { ...t, endsAt: now + t.pausedRemainingMs!, pausedRemainingMs: null }
}

/** A timer's length for its label: "45 sec", "10 min", "1 hr 30 min". */
export function formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds} sec`
    const h = Math.floor(seconds / 3600)
    const m = Math.round((seconds % 3600) / 60)
    if (!h) return `${m} min`
    return m ? `${h} hr ${m} min` : `${h} hr`
}

/** "9:41", or "1:05:00" from an hour up. */
export function formatRemaining(ms: number): string {
    const total = Math.max(0, Math.ceil(ms / 1000))
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    const s = String(total % 60).padStart(2, '0')
    return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}
