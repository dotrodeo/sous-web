import { useColorScheme } from 'react-native'

// The web app's design tokens (src/index.css).
const light = {
    brand: '#ffc93c',
    onBrand: '#1b1b1f',
    accent: '#3b5bff',
    accentFill: '#3b5bff',
    accentSoft: '#eaeeff',
    stocked: '#33c47a',
    low: '#ffc93c',
    alert: '#fb7163',
    ink: '#1b1b1f',
    ink60: '#5c5c66',
    ink40: '#9a9aa3',
    line: '#ececef',
    surface: '#ffffff',
    canvas: '#f3f3f5',
    chip: '#efeff2',
    inverse: '#1b1b1f',
}

export type Theme = typeof light

const dark: Theme = {
    ...light,
    accent: '#8fa3ff',
    accentSoft: '#222a4d',
    alert: '#ff7f72',
    ink: '#f2f2f5',
    ink60: '#a6a6b0',
    ink40: '#6e6e78',
    line: '#2e2e33',
    surface: '#1c1c1f',
    canvas: '#121214',
    chip: '#2a2a2e',
    inverse: '#2f2f35',
}

export function useTheme(): Theme {
    return useColorScheme() === 'dark' ? dark : light
}

export const fonts = {
    regular: 'Jost_400Regular',
    medium: 'Jost_500Medium',
    bold: 'Jost_700Bold',
}
