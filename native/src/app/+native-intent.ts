import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing'
import { findUrl } from '@shared/recipeEdit'
import { timerPath } from '../lib/cookTimers'

/** Links that don't name a screen themselves: a tap on a timer's Lock Screen card
 *  (soupson://timer?recipe=12) goes to its recipe, and a link shared from another app
 *  (soupson://expo-sharing) to the recipe form, which reads the recipe from it. */
export function redirectSystemPath({ path }: { path: string }): string {
    const timer = path.match(/\btimer\?recipe=(\d*)/)
    if (timer) return timerPath(timer[1])
    if (!path.includes('expo-sharing')) return path
    try {
        const url = findUrl(
            getSharedPayloads()
                .map((shared) => shared.value)
                .join('\n'),
        )
        clearSharedPayloads()
        return url ? `/recipe-edit?url=${encodeURIComponent(url)}` : '/'
    } catch {
        return '/'
    }
}
