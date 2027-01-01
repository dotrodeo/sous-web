import { expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import indexCss from '../../src/index.css?raw'
import uiCss from '../../src/ui.css?raw'
import { toCss } from '../design/css'
import { colors } from '../design/tokens'

// Fails when tokens.css is behind tokens.ts: run `npm run tokens`.
it('has tokens.css up to date', async () => {
    await expect(toCss()).toMatchFileSnapshot('../../src/tokens.css')
})

it('colors the browser like the header', () => {
    expect(indexHtml.toLowerCase()).toContain(`name="theme-color" content="${colors.light.brand}"`)
})

/** The declarations in a stylesheet that set a value the tokens should. */
function strayValues(css: string) {
    return css.split('\n').filter((line) => {
        if (/#[0-9a-f]{3,8}\b|rgba?\(/i.test(line)) return true
        if (/\b(font-size|font-weight): \d.*(px|00);/.test(line)) return true
        if (/\bgap: .*\dpx/.test(line)) return true
        // The header's curve is drawn with elliptical corners.
        return /border-radius: .*\d\dpx/.test(line) && !line.includes('/')
    })
}

it('takes every color, font size, weight, radius and gap from the tokens', () => {
    expect(strayValues(indexCss + uiCss)).toEqual([])
})

const screens = import.meta.glob<string>('../../native/src/**/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true,
})

it('takes Soupson’s colors, font sizes and weights from the tokens too', () => {
    expect(Object.keys(screens).length).toBeGreaterThan(10)
    const stray = Object.entries(screens).flatMap(([file, source]) =>
        source
            .split('\n')
            .filter((line) => /['"]#[0-9a-f]{3,8}['"]|rgba?\(|font(Size|Weight): \d/i.test(line))
            .map((line) => `${file}: ${line.trim()}`),
    )
    expect(stray).toEqual([])
})
