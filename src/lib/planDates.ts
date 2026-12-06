// Plan dates are full ISO8601; days are grouped and labelled by their YYYY-MM-DD key.

export const dayKey = (date: string | null): string | null => (date ? date.slice(0, 10) : null)

/** Today in the device's time zone. */
export function todayKey(): string {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Noon UTC so slicing the day back out is timezone-stable. */
export const isoFromKey = (key: string): string => `${key}T12:00:00.000Z`
