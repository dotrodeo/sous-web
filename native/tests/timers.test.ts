import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Timer } from '@shared/timers'
import { createTimers } from '../src/lib/timers'

const soup = { key: '1:0:10 minutes', label: 'step 1 · 10 min', detail: 'soup', recipeId: 1 }

function setUp(saved = new Map<string, string>()) {
    const phone = { onScreen: true }
    const alerts = { schedule: vi.fn<(t: Timer) => void>(), cancel: vi.fn<(id: string) => void>() }
    const alarm = { ring: vi.fn(), stop: vi.fn() }
    const timers = createTimers({
        storage: {
            getItem: async (key) => saved.get(key) ?? null,
            setItem: async (key, value) => saved.set(key, value),
        },
        alerts,
        alarm,
        isOnScreen: () => phone.onScreen,
    })
    return { timers, alerts, alarm, phone, saved }
}

describe('timers', () => {
    beforeEach(() => vi.useFakeTimers({ now: 1_800_000_000_000 }))
    afterEach(() => vi.useRealTimers())

    it('ring on screen until stopped', () => {
        const { timers, alerts, alarm } = setUp()
        timers.start({ ...soup, seconds: 600 })
        timers.start({ ...soup, seconds: 600 })
        expect(timers.get()).toHaveLength(1)
        expect(alerts.schedule).toHaveBeenCalledOnce()

        vi.advanceTimersByTime(599_000)
        expect(alarm.ring).not.toHaveBeenCalled()
        vi.advanceTimersByTime(1500)
        expect(alarm.ring).toHaveBeenCalledOnce()

        alarm.stop.mockClear()
        timers.stop(timers.get()[0].id)
        expect(alarm.stop).toHaveBeenCalled()
        expect(timers.get()).toEqual([])
    })

    it('leave it to the phone’s alert while the app is in the background', () => {
        const { timers, alarm, phone } = setUp()
        timers.start({ ...soup, seconds: 60 })
        phone.onScreen = false
        vi.advanceTimersByTime(120_000)
        expect(timers.get()[0].done).toBe(false)
        phone.onScreen = true
        timers.check()
        expect(timers.get()[0].done).toBe(true)
        expect(alarm.ring).not.toHaveBeenCalled()
    })

    it('keep their alert in step when paused, resumed or given a minute', () => {
        const { timers, alerts } = setUp()
        timers.start({ ...soup, seconds: 60 })
        const { id } = timers.get()[0]
        timers.pause(id)
        expect(alerts.cancel).toHaveBeenLastCalledWith(id)
        vi.advanceTimersByTime(300_000)
        timers.addMinute(id)
        expect(alerts.schedule).toHaveBeenCalledOnce()
        timers.resume(id)
        expect(alerts.schedule.mock.lastCall![0].endsAt).toBe(Date.now() + 120_000)
    })

    it('come back after a restart, next to any started since', async () => {
        const first = setUp()
        first.timers.start({ ...soup, seconds: 600 })
        const second = setUp(first.saved)
        const loading = second.timers.load()
        second.timers.start({ ...soup, key: 'other', seconds: 60 })
        await loading
        expect(second.timers.get().map((t) => t.key)).toEqual([soup.key, 'other'])
    })
})
