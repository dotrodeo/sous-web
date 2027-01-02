// The design system's values, for the web app and Soupson alike. The web app reads them
// as CSS variables from src/tokens.css, which `npm run tokens` writes from this file;
// Soupson imports them in native/src/theme.ts. How to use them: shared/design/README.md.

const light = {
    brand: '#ffc93c',
    /** Text and icons on the yellow, in both themes. */
    onBrand: '#1b1b1f',
    onBrandDim: '#6b5400',

    /** Accent text, icons and borders. */
    accent: '#3b5bff',
    /** Accent backgrounds, behind `onAccent`. */
    accentFill: '#3b5bff',
    accentSoft: '#eaeeff',

    /** Text and icons on any strong fill: accent, stocked, alert, inverse. */
    onAccent: '#ffffff',
    onAccentDim: 'rgba(255, 255, 255, 0.85)',
    /** Controls on a strong fill, such as cook mode's buttons. */
    glass: 'rgba(255, 255, 255, 0.18)',
    glassStrong: 'rgba(255, 255, 255, 0.3)',

    /** In stock. */
    stocked: '#33c47a',
    /** Running low, or only some of a recipe's ingredients. */
    partial: '#ffc93c',
    /** Out, unchecked, off. */
    out: '#d7d8de',
    alert: '#fb7163',
    alertSoft: '#ffe7e3',
    alertFaint: '#fff5f4',

    ink: '#1b1b1f',
    ink60: '#5c5c66',
    /** Placeholders, counts and quiet icons: too faint for anything people must read. */
    ink40: '#9a9aa3',

    line: '#ececef',
    surface: '#ffffff',
    canvas: '#f3f3f5',
    chip: '#efeff2',
    /** Hover on chip-colored controls. */
    hover: '#e4e4e8',
    /** The selected option in a segmented control. */
    raised: '#ffffff',
    /** Dark in both themes, such as toasts. */
    inverse: '#1b1b1f',
    /** Dims the page behind a sheet or pop-up. */
    scrim: 'rgba(27, 27, 31, 0.45)',
}

export type Colors = typeof light
export type ColorName = keyof Colors

/** The brand yellow and the fills stay the same in the dark. */
const dark: Colors = {
    ...light,
    accent: '#8fa3ff',
    accentSoft: '#222a4d',
    out: '#3a3a41',
    alert: '#ff7f72',
    alertSoft: '#3b2321',
    alertFaint: '#2b1f1e',
    ink: '#f2f2f5',
    ink60: '#a6a6b0',
    ink40: '#6e6e78',
    line: '#2e2e33',
    surface: '#1c1c1f',
    canvas: '#121214',
    chip: '#2a2a2e',
    hover: '#34343a',
    raised: '#3a3a40',
    inverse: '#2f2f35',
}

export const colors = { light, dark }

/** Font sizes in px. The first four are also iOS's footnote, subhead, body and title. */
export const text = {
    /** Badges, tab labels, counts. */
    caption: 13,
    /** Labels, summaries, hints. */
    small: 15,
    /** Rows, fields, buttons, paragraphs. */
    body: 17,
    /** Small headings. */
    title: 20,
    /** Sheet, pop-up and section headings. */
    heading: 26,
    display: 32,
    /** The one title at the top of a screen. */
    page: 44,
    /** Cook mode's step number. */
    jumbo: 54,
}

/** Weights of Jost. */
export const weight = { regular: 400, medium: 500, semibold: 600, bold: 700 }

/** Letter spacing in em: large text is set tighter. */
export const tracking = { page: -0.02, heading: -0.01 }

/** Line heights, as multiples of the font size. */
export const leading = { tight: 1.05, body: 1.45 }

/** Gaps and padding, in px. */
export const space = {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    section: 32,
    page: 48,
}

/** Corner radii, in px. */
export const radius = {
    /** Small things inside a control or row. */
    small: 10,
    /** Fields, buttons, menus. */
    control: 14,
    /** Cards and rows that stand alone. */
    card: 18,
    /** Sheets, pop-ups, empty states. */
    sheet: 26,
    /** Chips, badges, search, switches. */
    pill: 999,
}

/** Fixed sizes of controls, in px. */
export const size = {
    /** The smallest thing to tap. */
    tap: 44,
    /** Round buttons: add, back, more. */
    round: 50,
    /** Text fields and the main button of a form. */
    field: 54,
    /** A row in a card. */
    row: 60,
    /** Check circles and stock dots. */
    mark: 24,
    /** The soft square behind an icon in a row. */
    tile: 30,
}

/** Shadows, in the CSS syntax that React Native's `boxShadow` also takes. */
export const shadow = {
    /** The selected option in a segmented control. */
    raised: '0 2px 6px -2px rgba(0, 0, 0, 0.2)',
    card: '0 6px 18px -13px rgba(0, 0, 0, 0.3)',
    /** A card under the pointer or being dragged. */
    lifted: '0 14px 26px -14px rgba(0, 0, 0, 0.35)',
    /** Over the page: menus, toasts, timers. */
    floating: '0 16px 36px -12px rgba(0, 0, 0, 0.45)',
    sheet: '0 -10px 40px -12px rgba(0, 0, 0, 0.3)',
    dialog: '0 30px 70px -20px rgba(0, 0, 0, 0.5)',
    /** Under the accent color's main actions. */
    action: '0 8px 18px -8px rgba(59, 91, 255, 0.55)',
    danger: '0 8px 18px -8px rgba(251, 113, 99, 0.6)',
}

/** Durations, in ms. */
export const motion = {
    /** Hover, press, color. */
    fast: 120,
    /** Anything that moves or resizes. */
    slow: 250,
}
