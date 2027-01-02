import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pausedAt, resumedAt, withMinuteMore, type Timer } from '@shared/timers'
import {
    createLockScreenTimers,
    readTimerButton,
    timerActivityProps,
    type TimerActivity,
    type TimerActivityProps,
} from '../src/lib/lockScreenTimers'

const NOW = 1_800_000_000_000
const timer = (id: string, seconds = 600): Timer => ({
    id,
    key: id,
    label: 'Step 1 · 10 min',
    detail: 'Soup',
    recipeId: 1,
    endsAt: NOW + seconds * 1000,
    done: false,
})

/** A Lock Screen that remembers what's on it, as iOS does when the app is closed. */
function phone() {
    const up = new Map<string, TimerActivityProps>()
    const saved = new Map<string, string>()
    const handle = (id: string): TimerActivity => ({
        getId: () => id,
        update: async (props) => void up.set(id, props),
        end: async () => void up.delete(id),
    })
    const start = vi.fn((props: TimerActivityProps) => {
        const id = `activity-${start.mock.calls.length}`
        up.set(id, props)
        return handle(id)
    })
    const open = () =>
        createLockScreenTimers(
            { start, getInstances: () => [...up.keys()].map(handle) },
            {
                getItem: async (key) => saved.get(key) ?? null,
                setItem: async (key, value) => saved.set(key, value),
            },
        )
    return { up, start, open, shows: () => [...up.values()].map((p) => `${p.id} ${p.state}`) }
}

const settle = () => vi.advanceTimersByTimeAsync(0)

describe('timers on the Lock Screen', () => {
    beforeEach(() => vi.useFakeTimers({ now: NOW }))
    afterEach(() => vi.useRealTimers())

    it('follow each timer from start to stop', async () => {
        const { open, shows, up } = phone()
        const lockScreen = open()
        await lockScreen.load([])
        const soup = timer('soup')
        lockScreen.sync([soup, timer('rice')])
        expect(shows()).toEqual(['soup running', 'rice running'])

        const paused = pausedAt(soup)
        lockScreen.sync([paused, timer('rice')])
        await settle()
        expect(shows()).toEqual(['soup paused', 'rice running'])
        expect([...up.values()][0].left).toBe('10:00')

        lockScreen.sync([resumedAt(paused)])
        await settle()
        expect(shows()).toEqual(['soup running'])
    })

    it('pick up where they were after a restart', async () => {
        const { open, shows, start } = phone()
        const before = open()
        await before.load([])
        before.sync([timer('soup'), timer('rice')])
        await settle()

        await open().load([timer('soup')])
        await settle()
        expect(shows()).toEqual(['soup running'])
        expect(start).toHaveBeenCalledTimes(2)
    })

    it('stay away once swiped away, or when iOS says no', async () => {
        const { open, up, start } = phone()
        const before = open()
        await before.load([])
        before.sync([timer('soup')])
        up.clear()
        const after = open()
        await after.load([timer('soup')])
        after.sync([withMinuteMore(timer('soup'))])
        await settle()
        expect(start).toHaveBeenCalledOnce()

        start.mockImplementationOnce(() => {
            throw new Error('turned off in Settings')
        })
        after.sync([timer('rice')])
        after.sync([withMinuteMore(timer('rice'))])
        expect(start).toHaveBeenCalledTimes(2)
    })

    it('never count down to before they started', () => {
        const ended = timerActivityProps(timer('soup', -30))
        expect(ended.from).toBeLessThanOrEqual(ended.endsAt)
    })

    it('read their buttons', () => {
        expect(readTimerButton('pause:timer-1-2')).toEqual({ action: 'pause', id: 'timer-1-2' })
        expect(readTimerButton('constructor:timer-1')).toBeNull()
        expect(readTimerButton('pause')).toBeNull()
    })

    it('get a full minute more after ending while the app was away', () => {
        expect(withMinuteMore(timer('soup', -300)).endsAt).toBe(NOW + 60_000)
    })
})
