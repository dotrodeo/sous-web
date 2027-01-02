// Writes the tokens as the web app's CSS variables. src/tokens.css is this function's
// output, checked by shared/tests/design.test.ts and rewritten by `npm run tokens`.

import {
    colors,
    leading,
    motion,
    radius,
    shadow,
    size,
    space,
    text,
    tracking,
    weight,
} from './tokens'

/** ink60 → ink-60, accentSoft → accent-soft */
const kebab = (name: string) => name.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase()

const block = (selector: string, lines: string[]) =>
    `${selector} {\n${lines.map((line) => `    ${line};\n`).join('')}}\n`

function variables(prefix: string, values: Record<string, string | number>, unit = '') {
    return Object.entries(values).map(
        ([name, value]) => `--${prefix}${kebab(name)}: ${value}${unit}`,
    )
}

export function toCss(): string {
    const { light, dark } = colors
    const changed = Object.fromEntries(
        Object.entries(dark).filter(([name, value]) => light[name as keyof typeof light] !== value),
    )
    return [
        '/* Written by `npm run tokens` from shared/design/tokens.ts. Change that file, not this one. */\n',
        block(':root', [
            ...variables('', light),
            "--font: 'Jost', system-ui, -apple-system, sans-serif",
            ...variables('text-', text, 'px'),
            ...variables('weight-', weight),
            ...variables('tracking-', tracking, 'em'),
            ...variables('leading-', leading),
            ...variables('space-', space, 'px'),
            ...variables('radius-', radius, 'px'),
            ...variables('size-', size, 'px'),
            ...variables('shadow-', shadow),
            ...variables('motion-', motion, 'ms'),
            'color-scheme: light',
        ]),
        '/* data-theme is set on <html> by the inline script in index.html and src/lib/theme.ts. */',
        block(":root[data-theme='dark']", [...variables('', changed), 'color-scheme: dark']),
    ].join('\n')
}
