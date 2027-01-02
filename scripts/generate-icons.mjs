// Generates the logo SVGs and PNG icons from one vector source: a smiling soup
// bowl in a tipped chef's hat (an outlined hat on a solid sunflower bowl with a
// cobalt face) on a cobalt tile, plus "soupson" set in Jost 600 and converted to
// outlines so the SVGs don't depend on the font. No npm dependencies: PNGs are
// rasterized with headless Chrome or chrome-headless-shell.
//
// Usage: CHROME_PATH=/path/to/chrome node scripts/generate-icons.mjs
//
// src/components/Icons.tsx (<Logo>) draws the same mark with CSS color tokens;
// keep the two in sync.
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const COBALT = '#3B5BFF'
const SUNFLOWER = '#FFC93C'
const INK = '#1B1B1F'

const HAT =
    'M34.4 62 V48.7 A12.9 12.9 0 0 1 35.5 22.9 A16 16 0 0 1 64.5 22.9 A12.9 12.9 0 0 1 65.6 48.7 V62'
/** The hat is tipped, and sits just behind the bowl's rim. */
const HAT_TILT = 'rotate(-8 50 57) translate(1 -1.2)'
const BOWL = 'M19 57 H81 C81 76 68.5 87 50 87 C31.5 87 19 76 19 57 Z'
const EYES = 'M40 64.5 v2.2 M60 64.5 v2.2'
const SMILE = 'M42.5 72.5 C45 77.9 55 77.9 57.5 72.5'
/** Line widths on the 100x100 grid. Small favicons use heavier ones so the lines stay visible. */
const LINES = { hat: 4.5, eyes: 5.4, smile: 4.4 }
const SMALL_LINES = { hat: 6, eyes: 7.5, smile: 6 }

/** "soupson" outlines at 100 units per em, baseline at y=0. */
const WORDMARK =
    'M8.7 -15.9 2.4 -7.8Q5 -5.3 8.25 -3.15Q11.5 -1 15.55 0.3Q19.6 1.6 24.5 1.6Q32.4 1.6 36.9 -2.25Q41.4 -6.1 41.4 -13Q41.4 -17.2 39.5 -19.8Q37.6 -22.4 34.45 -24.15Q31.3 -25.9 27.6 -27.3Q24.6 -28.6 22.25 -29.5Q19.9 -30.4 18.65 -31.55Q17.4 -32.7 17.4 -34.2Q17.4 -35.9 18.65 -36.75Q19.9 -37.6 22.1 -37.6Q25.4 -37.6 28.85 -35.9Q32.3 -34.2 34.8 -31.5L40.5 -39.5Q38.3 -41.7 35.4 -43.35Q32.5 -45 29.1 -46Q25.7 -47 21.8 -47Q17.2 -47 13.45 -45.55Q9.7 -44.1 7.5 -41.25Q5.3 -38.4 5.3 -34.3Q5.3 -30 7.25 -27.25Q9.2 -24.5 12.2 -22.85Q15.2 -21.2 18.4 -20Q21.8 -18.9 24 -17.9Q26.2 -16.9 27.35 -15.65Q28.5 -14.4 28.5 -12.6Q28.5 -10.6 27.1 -9.45Q25.7 -8.3 23.1 -8.3Q21.1 -8.3 18.85 -9.1Q16.6 -9.9 14.1 -11.55Q11.6 -13.2 8.7 -15.9ZM45.2 -23Q45.2 -15.9 48.55 -10.45Q51.9 -5 57.65 -2Q63.4 1 70.7 1Q78 1 83.75 -2Q89.5 -5 92.85 -10.45Q96.2 -15.9 96.2 -23Q96.2 -30.2 92.85 -35.6Q89.5 -41 83.75 -44Q78 -47 70.7 -47Q63.4 -47 57.65 -44Q51.9 -41 48.55 -35.6Q45.2 -30.2 45.2 -23ZM58.4 -23Q58.4 -26.9 60.05 -29.9Q61.7 -32.9 64.5 -34.5Q67.3 -36.1 70.7 -36.1Q74.1 -36.1 76.9 -34.5Q79.7 -32.9 81.35 -29.9Q83 -26.9 83 -23Q83 -19.1 81.35 -16.15Q79.7 -13.2 76.9 -11.55Q74.1 -9.9 70.7 -9.9Q67.3 -9.9 64.5 -11.55Q61.7 -13.2 60.05 -16.15Q58.4 -19.1 58.4 -23ZM117.3 -18V-46H103.9V-16.6Q103.9 -8.4 107.95 -3.7Q112 1 120.2 1Q125.1 1 128.5 -1.05Q131.9 -3.1 134.1 -7V0H147V-46H134.1V-18Q134.1 -15.1 132.95 -13Q131.8 -10.9 129.75 -9.75Q127.7 -8.6 124.9 -8.6Q120.9 -8.6 119.1 -11.05Q117.3 -13.5 117.3 -18ZM170.5 22V-46H157.5V22ZM208.3 -23Q208.3 -30.9 205.2 -36.35Q202.1 -41.8 197.05 -44.6Q192 -47.4 186.2 -47.4Q180.3 -47.4 175.95 -44.4Q171.6 -41.4 169.25 -35.95Q166.9 -30.5 166.9 -23Q166.9 -15.6 169.25 -10.1Q171.6 -4.6 175.95 -1.6Q180.3 1.4 186.2 1.4Q192 1.4 197.05 -1.4Q202.1 -4.2 205.2 -9.7Q208.3 -15.2 208.3 -23ZM194.9 -23Q194.9 -18.9 193.2 -16Q191.5 -13.1 188.65 -11.6Q185.8 -10.1 182.4 -10.1Q179.5 -10.1 176.75 -11.55Q174 -13 172.25 -15.9Q170.5 -18.8 170.5 -23Q170.5 -27.2 172.25 -30.1Q174 -33 176.75 -34.45Q179.5 -35.9 182.4 -35.9Q185.8 -35.9 188.65 -34.4Q191.5 -32.9 193.2 -30Q194.9 -27.1 194.9 -23ZM218.3 -15.9 212 -7.8Q214.6 -5.3 217.85 -3.15Q221.1 -1 225.15 0.3Q229.2 1.6 234.1 1.6Q242 1.6 246.5 -2.25Q251 -6.1 251 -13Q251 -17.2 249.1 -19.8Q247.2 -22.4 244.05 -24.15Q240.9 -25.9 237.2 -27.3Q234.2 -28.6 231.85 -29.5Q229.5 -30.4 228.25 -31.55Q227 -32.7 227 -34.2Q227 -35.9 228.25 -36.75Q229.5 -37.6 231.7 -37.6Q235 -37.6 238.45 -35.9Q241.9 -34.2 244.4 -31.5L250.1 -39.5Q247.9 -41.7 245 -43.35Q242.1 -45 238.7 -46Q235.3 -47 231.4 -47Q226.8 -47 223.05 -45.55Q219.3 -44.1 217.1 -41.25Q214.9 -38.4 214.9 -34.3Q214.9 -30 216.85 -27.25Q218.8 -24.5 221.8 -22.85Q224.8 -21.2 228 -20Q231.4 -18.9 233.6 -17.9Q235.8 -16.9 236.95 -15.65Q238.1 -14.4 238.1 -12.6Q238.1 -10.6 236.7 -9.45Q235.3 -8.3 232.7 -8.3Q230.7 -8.3 228.45 -9.1Q226.2 -9.9 223.7 -11.55Q221.2 -13.2 218.3 -15.9ZM254.8 -23Q254.8 -15.9 258.15 -10.45Q261.5 -5 267.25 -2Q273 1 280.3 1Q287.6 1 293.35 -2Q299.1 -5 302.45 -10.45Q305.8 -15.9 305.8 -23Q305.8 -30.2 302.45 -35.6Q299.1 -41 293.35 -44Q287.6 -47 280.3 -47Q273 -47 267.25 -44Q261.5 -41 258.15 -35.6Q254.8 -30.2 254.8 -23ZM268 -23Q268 -26.9 269.65 -29.9Q271.3 -32.9 274.1 -34.5Q276.9 -36.1 280.3 -36.1Q283.7 -36.1 286.5 -34.5Q289.3 -32.9 290.95 -29.9Q292.6 -26.9 292.6 -23Q292.6 -19.1 290.95 -16.15Q289.3 -13.2 286.5 -11.55Q283.7 -9.9 280.3 -9.9Q276.9 -9.9 274.1 -11.55Q271.3 -13.2 269.65 -16.15Q268 -19.1 268 -23ZM343.2 -28V0H356.6V-29.4Q356.6 -37.7 352.6 -42.35Q348.6 -47 340.4 -47Q335.5 -47 332.05 -44.95Q328.6 -42.9 326.5 -39V-46H313.5V0H326.5V-28Q326.5 -30.9 327.6 -33Q328.7 -35.1 330.8 -36.25Q332.9 -37.4 335.6 -37.4Q339.6 -37.4 341.4 -35Q343.2 -32.6 343.2 -28Z'
const WORDMARK_WIDTH = 485

/** The bowl and hat on a 100x100 grid, optionally scaled about the center (maskable icons). */
function bowl(scale = 1, lines = LINES) {
    const t = scale === 1 ? '' : ` transform="translate(50 50) scale(${scale}) translate(-50 -50)"`
    return (
        `<g${t} fill="none" stroke="${SUNFLOWER}" stroke-width="${lines.hat}" stroke-linecap="round" stroke-linejoin="round">` +
        `<path transform="${HAT_TILT}" d="${HAT}"/><path fill="${SUNFLOWER}" stroke-width="${LINES.hat}" d="${BOWL}"/>` +
        `<g stroke="${COBALT}"><path stroke-width="${lines.eyes}" d="${EYES}"/>` +
        `<path stroke-width="${lines.smile}" d="${SMILE}"/></g></g>`
    )
}

/** 'tile': rounded tile with transparent corners. 'square': full bleed (the OS applies its own mask). */
function mark(shape, scale = 1, lines = LINES) {
    const bg =
        shape === 'tile'
            ? `<rect x="2" y="2" width="96" height="96" rx="23" fill="${COBALT}"/>`
            : `<rect width="100" height="100" fill="${COBALT}"/>`
    return bg + bowl(scale, lines)
}

const svg = (inner, width, height, viewBox) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}">${inner}</svg>\n`

const wordmark = () =>
    svg(
        `${mark('tile')}<path transform="translate(124 76)" fill="${INK}" d="${WORDMARK}"/>`,
        Math.round((92 * WORDMARK_WIDTH) / 100),
        92,
        `0 0 ${WORDMARK_WIDTH} 100`,
    )

const PNGS = [
    // [file, size, shape, scale, lines]
    ['favicon.png', 32, 'tile', 1.1, SMALL_LINES],
    ['favicon-16.png', 16, 'tile', 1.1, SMALL_LINES],
    ['favicon-32.png', 32, 'tile', 1.1, SMALL_LINES],
    ['favicon-48.png', 48, 'tile', 1.1, SMALL_LINES],
    ['apple-touch-icon.png', 180, 'square', 1, LINES],
    ['icon-192.png', 192, 'square', 1, LINES],
    ['icon-512.png', 512, 'square', 1, LINES],
    // Maskable icons keep the bowl inside the central 80% safe zone.
    ['icon-maskable-192.png', 192, 'square', 0.85, LINES],
    ['icon-maskable-512.png', 512, 'square', 0.85, LINES],
]

const icons = new URL('../public/icons/', import.meta.url)
await writeFile(new URL('logo-mark.svg', icons), svg(mark('tile'), 100, 100, '0 0 100 100'))
await writeFile(new URL('logo-wordmark.svg', icons), wordmark())
console.log('wrote logo-mark.svg, logo-wordmark.svg')

const chrome = process.env.CHROME_PATH
if (!chrome) {
    console.error('Set CHROME_PATH to a Chrome or chrome-headless-shell binary to render the PNGs.')
    process.exit(1)
}
const tmp = await mkdtemp(path.join(tmpdir(), 'soupson-icons-'))
try {
    for (const [file, size, shape, scale, lines] of PNGS) {
        const src = path.join(tmp, `${file}.svg`)
        await writeFile(src, svg(mark(shape, scale, lines), size, size, '0 0 100 100'))
        execFileSync(
            chrome,
            [
                '--headless',
                '--no-sandbox',
                '--hide-scrollbars',
                '--default-background-color=00000000',
                `--window-size=${size},${size}`,
                `--screenshot=${new URL(file, icons).pathname}`,
                `file://${src}`,
            ],
            { stdio: 'ignore' },
        )
        console.log('wrote', file)
    }
} finally {
    await rm(tmp, { recursive: true, force: true })
}
