// Cooking timers on the phone. One that ends while Soupson is on screen rings until it's
// stopped; the phone itself alerts for one that ends while it isn't, even if Soupson was
// closed. lib/cookTimers.ts supplies the real storage, alerts and alarm.
import {
    isRunning,
    pausedAt,
    restoreTimers,
    resumedAt,
    withMinuteMore,
    type Timer,
} from '@shared/timers'
import type { Storage } from './savedCopy'

const STORAGE_KEY = 'soupson-timers'
/** One noticed later than this has already had its alert; don't ring on top of it. */
const LATE_MS = 15_000

interface TimerDeps {
    storage: Pick<Storage, 'getItem' | 'setItem'>
    /** The phone's own alert for when the timer ends. Scheduling again replaces it. */
    alerts: { schedule: (timer: Timer) => void; cancel: (id: string) => void }
    alarm: { ring: () => void; stop: () => void }
    isOnScreen: () => boolean
}

export type NewTimer = Pick<Timer, 'key' | 'label' | 'detail' | 'recipeId'> & { seconds: number }

export function createTimers({ storage, alerts, alarm, isOnScreen }: TimerDeps) {
    let timers: Timer[] = []
    let ticking: ReturnType<typeof setInterval> | undefined
    const listeners = new Set<() => void>()

    function set(next: Timer[]) {
        timers = next
        const running = timers.some(isRunning)
        if (running && ticking === undefined) ticking = setInterval(check, 500)
        if (!running && ticking !== undefined) {
            clearInterval(ticking)
            ticking = undefined
        }
        if (!timers.some((t) => t.done)) alarm.stop()
        listeners.forEach((listener) => listener())
        storage.setItem(STORAGE_KEY, JSON.stringify(timers)).catch(() => {})
    }

    /** Changes one timer, and its alert to match. */
    function change(id: string, to: (t: Timer) => Timer) {
        const timer = timers.find((t) => t.id === id)
        if (!timer) return
        const next = to(timer)
        set(timers.map((t) => (t.id === id ? next : t)))
        if (isRunning(next)) alerts.schedule(next)
        else alerts.cancel(id)
    }

    /** Finishes the timers whose time is up. Also call it when the app comes on screen. */
    function check() {
        // In the background the phone's alert does this; finish them on return.
        if (!isOnScreen()) return
        const now = Date.now()
        const ended = timers.filter((t) => isRunning(t) && t.endsAt <= now)
        if (ended.length === 0) return
        set(timers.map((t) => (ended.includes(t) ? { ...t, done: true } : t)))
        if (ended.some((t) => now - t.endsAt < LATE_MS)) alarm.ring()
    }

    return {
        get: () => timers,
        subscribe(listener: () => void) {
            listeners.add(listener)
            return () => {
                listeners.delete(listener)
            }
        },
        check,
        /** Brings back the timers from last time. Their alerts are still scheduled. */
        async load() {
            const saved = await storage.getItem(STORAGE_KEY).catch(() => null)
            const restored = restoreTimers(saved)
            if (restored.length === 0) return
            set([...restored, ...timers])
            check()
        },
        start({ seconds, ...timer }: NewTimer) {
            if (timers.some((t) => t.key === timer.key && !t.done)) return
            const started: Timer = {
                ...timer,
                id: `timer-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
                endsAt: Date.now() + seconds * 1000,
                done: false,
            }
            set([...timers, started])
            alerts.schedule(started)
        },
        /** Cancels a running timer, or puts away a finished one and its alarm. */
        stop(id: string) {
            set(timers.filter((t) => t.id !== id))
            alerts.cancel(id)
        },
        addMinute: (id: string) => change(id, withMinuteMore),
        pause: (id: string) => change(id, (t) => (isRunning(t) ? pausedAt(t) : t)),
        resume: (id: string) => change(id, (t) => (t.pausedRemainingMs != null ? resumedAt(t) : t)),
        /** Forgets them all (sign-out). */
        clear() {
            timers.forEach((t) => alerts.cancel(t.id))
            set([])
        },
    }
}
