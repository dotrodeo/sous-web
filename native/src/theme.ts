// The design system (shared/design) in React Native's terms.
import { useColorScheme } from 'react-native'
import { colors, leading, text, tracking, type Colors } from '@shared/design/tokens'

export { motion, radius, shadow, size, space } from '@shared/design/tokens'

export type Theme = Colors

/** The colors to use now. lib/colorScheme.ts applies the user's own choice of theme. */
export function useTheme(): Theme {
    return useColorScheme() === 'dark' ? colors.dark : colors.light
}

/** One font family per weight, because React Native can't pick a weight of a custom font. */
export const fonts = {
    regular: 'Jost_400Regular',
    medium: 'Jost_500Medium',
    semibold: 'Jost_600SemiBold',
    bold: 'Jost_700Bold',
}

/** Jost's own line height, as a multiple of the font size. */
const JOST_LINE = 1.445

/** Text at one of the design system's sizes and weights, shown in lowercase whatever its
 *  case, like the web app. What's typed in a field stays as typed, and so must anything
 *  where case matters, such as a share code: give those textTransform: 'none'. */
export function type(name: keyof typeof text, weight: keyof typeof fonts = 'regular') {
    const fontSize = text[name]
    const tight =
        name === 'page' ? tracking.page : name === 'heading' ? tracking.heading : undefined
    return {
        fontFamily: fonts[weight],
        fontSize,
        textTransform: 'lowercase' as const,
        ...(tight !== undefined && { letterSpacing: fontSize * tight }),
        // Jost's own line is taller than a one-line title needs. Pull the neighbors in
        // rather than set a smaller lineHeight: iOS cuts off letters taller than that.
        ...(name === 'page' && {
            marginVertical: -Math.round((fontSize * (JOST_LINE - leading.tight)) / 2),
        }),
    }
}

/** How every control looks while it's pressed. */
export const pressedStyle = { opacity: 0.5 }
