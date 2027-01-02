// Shows each cooking timer on the Lock Screen and in the Dynamic Island (a Live Activity,
// drawn by outside/timerActivity.ios.tsx). iOS counts the time down itself and is told when
// it ends, so a timer stays right while Soupson is suspended or closed.
import { formatRemaining, isPaused, isRunning, type Timer } from '@shared/timers'
import { colors } from '@shared/design/tokens'
import type { Storage } from './savedCopy'

const STORAGE_KEY = 'soupson-lock-screen'
const HOUR_MS = 60 * 60 * 1000

export interface TimerActivityProps {
    id: string
    label: string
    detail: string
    state: 'running' | 'paused' | 'done'
    /** Counting down from here (ms)… */
    from: number
    /** …to here. Never before `from`: SwiftUI crashes on that. */
    endsAt: number
    /** What's left, as text, for a paused timer. */
    left: string
    /** An hour or more left, which takes more room. */
    long: boolean
    colors: { fill: string; ink: string; dim: string; button: string; mark: string }
}

/** The parts of expo-widgets' LiveActivity used here. */
export interface TimerActivity {
    getId: () => string
    update: (props: TimerActivityProps, staleDate?: Date) => Promise<void>
    end: (when: 'immediate') => Promise<void>
}

export interface TimerActivities {
    start: (props: TimerActivityProps, url: string, staleDate: Date) => TimerActivity
    getInstances: () => TimerActivity[]
}

export function timerActivityProps(timer: Timer, now = Date.now()): TimerActivityProps {
    const left = isPaused(timer) ? timer.pausedRemainingMs! : timer.endsAt - now
    return {
        id: timer.id,
        label: timer.label.toLowerCase(),
        detail: timer.detail.toLowerCase(),
        state: timer.done ? 'done' : isPaused(timer) ? 'paused' : 'running',
        from: Math.min(now, timer.endsAt),
        endsAt: timer.endsAt,
        left: formatRemaining(left),
        long: left >= HOUR_MS,
        // The same in the light and the dark, like cook mode.
        colors: {
            fill: colors.light.accentFill,
            ink: colors.light.onAccent,
            dim: colors.light.onAccentDim,
            button: colors.light.glass,
            mark: colors.light.brand,
        },
    }
}

/** What a tap on a timer's Lock Screen card opens (+native-intent.ts). */
export function timerUrl(timer: Timer): string {
    return `soupson://timer?recipe=${timer.recipeId ?? ''}`
}

interface Shown {
    /** Null when iOS wouldn't show it, or the user swiped it away: leave it at that. */
    activity: TimerActivity | null
    /** What it shows, to tell when that changes. */
    state: string
}

const stateOf = (t: Timer) => JSON.stringify([t.endsAt, t.pausedRemainingMs ?? null, t.done])

export function createLockScreenTimers(
    activities: TimerActivities,
    storage: Pick<Storage, 'getItem' | 'setItem'>,
) {
    const shown = new Map<string, Shown>()
    // One at a time, so that a pause and a resume can't land the wrong way round.
    let queue: Promise<unknown> = Promise.resolve()
    const run = (work: () => Promise<void>) => {
        queue = queue.then(work).catch(() => {})
    }

    function start(timer: Timer): TimerActivity | null {
        try {
            const staleDate = new Date(timer.endsAt)
            return activities.start(timerActivityProps(timer), timerUrl(timer), staleDate)
        } catch {
            // Turned off in Settings, or too many already.
            return null
        }
    }

    /** Brings the Lock Screen in line with the timers. */
    function sync(timers: Timer[]) {
        let changed = false
        for (const timer of timers) {
            const state = stateOf(timer)
            const known = shown.get(timer.id)
            if (!known) {
                if (!isRunning(timer) || timer.endsAt <= Date.now()) continue
                shown.set(timer.id, { activity: start(timer), state })
                changed = true
            } else if (known.state !== state) {
                known.state = state
                const { activity } = known
                const staleDate = isRunning(timer) ? new Date(timer.endsAt) : undefined
                if (activity) run(() => activity.update(timerActivityProps(timer), staleDate))
            }
        }
        for (const [id, { activity }] of shown) {
            if (timers.some((t) => t.id === id)) continue
            shown.delete(id)
            changed = true
            if (activity) run(() => activity.end('immediate'))
        }
        if (!changed) return
        const ids = Object.fromEntries([...shown].map(([id, s]) => [id, s.activity?.getId() ?? '']))
        storage.setItem(STORAGE_KEY, JSON.stringify(ids)).catch(() => {})
    }

    return {
        sync,
        /** Finds the ones still up from before the app was closed, and removes any whose
         *  timer is gone. Call it once, before `sync`. */
        async load(timers: Timer[]) {
            const saved = await storage.getItem(STORAGE_KEY).catch(() => null)
            let ids: Record<string, string> = {}
            try {
                ids = JSON.parse(saved ?? '{}') as Record<string, string>
            } catch {
                // Start again.
            }
            const up = new Map(activities.getInstances().map((a) => [a.getId(), a]))
            for (const [timerId, activityId] of Object.entries(ids)) {
                const activity = up.get(activityId) ?? null
                up.delete(activityId)
                // No state, so the first sync refreshes it.
                shown.set(timerId, { activity, state: '' })
            }
            for (const activity of up.values()) run(() => activity.end('immediate'))
            sync(timers)
        },
    }
}

/** A button on the Lock Screen card, from its target: "pause:timer-1". */
export function readTimerButton(target: string) {
    const [action, id] = target.split(':')
    if (!id || !['pause', 'resume', 'more', 'stop'].includes(action)) return null
    return { action: action as 'pause' | 'resume' | 'more' | 'stop', id }
}
