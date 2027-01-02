import { expect, it } from 'vitest'
import { dateToDay, dayToDate, toDay, toExpiry } from '../src/lib/days'

it('keeps an expiry on the same day, whatever the time zone', () => {
    expect(toExpiry('2027-03-01')).toBe(new Date('2027-03-01').toISOString())
    expect(toDay('2027-03-01T00:00:00.000Z')).toBe('2027-03-01')
    expect(dateToDay(dayToDate('2027-03-01'))).toBe('2027-03-01')
    expect(toDay(null)).toBe('')
    expect(toExpiry('')).toBeNull()
})
