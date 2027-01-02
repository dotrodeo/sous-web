// Expiry dates are whole days, saved the way the web app does: midnight UTC of that day.
// Here a day is 'YYYY-MM-DD', or '' for none.

export function toDay(expiresAt: string | null | undefined): string {
    return expiresAt ? expiresAt.slice(0, 10) : ''
}

export function toExpiry(day: string): string | null {
    return day ? `${day}T00:00:00.000Z` : null
}

/** The start of the day where the phone is, for a date picker. */
export function dayToDate(day: string): Date {
    const [year, month, date] = day.split('-').map(Number)
    return new Date(year, month - 1, date)
}

export function dateToDay(date: Date): string {
    const two = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}
