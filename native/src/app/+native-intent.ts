import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing'
import { findUrl } from '@shared/recipeEdit'

/** Sends a link shared from another app (soupson://expo-sharing) to the recipe form, which
 *  reads the recipe from it. Everything else goes where it says. */
export function redirectSystemPath({ path }: { path: string }): string {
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
