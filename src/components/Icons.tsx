// Icons from the design handoff — exact SVG paths, rounded 2px line style on a
// 24px grid, stroke = currentColor. The logo mark uses the brand/accent tokens.
import type { CSSProperties } from 'react'

interface IconProps {
    size?: number
    className?: string
    style?: CSSProperties
}

function Svg({ size = 24, className, style, children }: IconProps & { children: React.ReactNode }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            style={style}
            aria-hidden="true"
        >
            {children}
        </svg>
    )
}

export const RecipesIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M2 4h7a3 3 0 0 1 3 3v13a2.5 2.5 0 0 0-2.5-2.5H2z" />
        <path d="M22 4h-7a3 3 0 0 0-3 3v13a2.5 2.5 0 0 1 2.5-2.5H22z" />
    </Svg>
)
export const PlanIcon = (p: IconProps) => (
    <Svg {...p}>
        <rect x="3" y="4" width="18" height="18" rx="3" />
        <path d="M3 9h18M8 2v4M16 2v4" />
    </Svg>
)
export const PantryIcon = (p: IconProps) => (
    <Svg {...p}>
        <rect x="6" y="2" width="12" height="20" rx="3" />
        <path d="M6 10h12M9 6v1M9 13v2" />
    </Svg>
)
export const ListIcon = (p: IconProps) => (
    <Svg {...p}>
        <circle cx="9" cy="20" r="1.4" />
        <circle cx="18" cy="20" r="1.4" />
        <path d="M1 2h3l2.6 13.4a1.5 1.5 0 0 0 1.5 1.2h9a1.5 1.5 0 0 0 1.5-1.2L22 6H5" />
    </Svg>
)
// Gear: lucide's "settings" icon (lucide-react 1.18.0, ISC).
export const SettingsIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
        <circle cx="12" cy="12" r="3" />
    </Svg>
)
export const PlusIcon = (p: IconProps) => (
    <Svg {...p} style={{ ...p.style }}>
        <path d="M12 5v14M5 12h14" />
    </Svg>
)
export const SearchIcon = (p: IconProps) => (
    <Svg {...p}>
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
    </Svg>
)
export const CheckIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M20 6 9 17l-5-5" />
    </Svg>
)
export const ChevronRightIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="m9 6 6 6-6 6" />
    </Svg>
)
export const EyeIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z" />
        <circle cx="12" cy="12" r="3" />
    </Svg>
)
export const EyeOffIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
        <path d="M16.7 16.7A9 9 0 0 1 12 18c-5 0-9-6-9-6a16 16 0 0 1 4.1-4.6m3.5-1.2A9 9 0 0 1 12 6c5 0 9 6 9 6a16 16 0 0 1-2.3 3" />
    </Svg>
)
export const ChevronLeftIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="m15 18-6-6 6-6" />
    </Svg>
)
export const CookIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M5 10h14v4a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" />
        <path d="M3 10h18" />
        <path d="M8 10V8a4 4 0 0 1 8 0v2" />
    </Svg>
)
export const EditIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </Svg>
)
export const GripIcon = (p: IconProps) => (
    <Svg {...p}>
        <circle cx="9" cy="5" r="1" />
        <circle cx="9" cy="12" r="1" />
        <circle cx="9" cy="19" r="1" />
        <circle cx="15" cy="5" r="1" />
        <circle cx="15" cy="12" r="1" />
        <circle cx="15" cy="19" r="1" />
    </Svg>
)
export const BellIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </Svg>
)
export const TrashIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
        <path d="M10 11v6M14 11v6" />
    </Svg>
)
export const PauseIcon = (p: IconProps) => (
    <Svg {...p}>
        {/* Solid, so it reads as "paused" at chip size. */}
        <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
        <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
    </Svg>
)
export const NoteIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M6 3h9l4 4v14H6z" />
        <path d="M9 11h7M9 15h7M9 7h4" />
    </Svg>
)
export const XIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
)
export const LinkIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M9 17H7A5 5 0 0 1 7 7h2" />
        <path d="M15 7h2a5 5 0 0 1 0 10h-2" />
        <path d="M8 12h8" />
    </Svg>
)
export const SwapIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M4 8h16l-4-4" />
        <path d="M20 16H4l4 4" />
    </Svg>
)

export const AlertCircleIcon = (p: IconProps) => (
    <Svg {...p}>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v5M12 16v.5" />
    </Svg>
)
export const ThumbUpIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z" />
        <path d="M7 10l4-7a2.5 2.5 0 0 1 2.5 3.2L12.5 9H19a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 17.6 20H7" />
    </Svg>
)
export const ThumbDownIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M17 14V3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1z" />
        <path d="M17 14l-4 7a2.5 2.5 0 0 1-2.5-3.2L11.5 15H5a2 2 0 0 1-2-2.4l1.4-7A2 2 0 0 1 6.4 4H17" />
    </Svg>
)

export const SparklesIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M10 3.5l1.6 4.4a2 2 0 0 0 1.2 1.2L17.2 10.7l-4.4 1.6a2 2 0 0 0-1.2 1.2L10 17.9l-1.6-4.4a2 2 0 0 0-1.2-1.2L2.8 10.7l4.4-1.6a2 2 0 0 0 1.2-1.2z" />
        <path d="M18.5 3v4M16.5 5h4M18 16v4M16 18h4" />
    </Svg>
)

export const ChevronDownIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="m6 9 6 6 6-6" />
    </Svg>
)
export const ChevronUpIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="m6 15 6-6 6 6" />
    </Svg>
)
/** Two-arrow refresh loop — the pantry "restock / staple" toggle. */
export const RestockIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M17 2l4 4-4 4" />
        <path d="M3 11V9a4 4 0 0 1 4-4h14" />
        <path d="M7 22l-4-4 4-4" />
        <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </Svg>
)
/** Shopping cart — marks a pantry item that's currently on the shopping list. */
export const ShoppingCartIcon = (p: IconProps) => (
    <Svg {...p}>
        <circle cx="9" cy="21" r="1.4" />
        <circle cx="18" cy="21" r="1.4" />
        <path d="M2 3h2.2l2.5 12.4a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.2L21 7H5" />
    </Svg>
)
/** Circle-minus — remove an item from the shopping list (keeps it in the catalog). */
export const MinusCircleIcon = (p: IconProps) => (
    <Svg {...p}>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12h8" />
    </Svg>
)
/** Calendar with an alert tick — "expiring soon" badge. */
export const CalendarAlertIcon = (p: IconProps) => (
    <Svg {...p}>
        <rect x="3" y="4" width="18" height="18" rx="3" />
        <path d="M3 9h18M8 2v4M16 2v4" />
        <path d="M12 12v3M12 18.5v.5" />
    </Svg>
)

/** Settings rows. */
export const ListLinesIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </Svg>
)
export const ShareQrIcon = (p: IconProps) => (
    <Svg {...p}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <path d="M14 14h3v3M21 14v.01M17 21h.01M21 17v4h-4" />
    </Svg>
)
export const ScanIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10" />
    </Svg>
)
export const LogoutIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5M21 12H9" />
    </Svg>
)
export const MoonIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.5 6.5 0 0 0 11 11Z" />
    </Svg>
)
export const CameraOffIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="m2 2 20 20" />
        <path d="M7 4h10l2 3h2a1 1 0 0 1 1 1v9.5M16.5 16.5A3.5 3.5 0 0 1 12 12M2 8.5V17a1 1 0 0 0 1 1h11" />
    </Svg>
)

/** Calendar with a plus — "add a date" / schedule-to-plan affordance. */
export const CalendarPlusIcon = (p: IconProps) => (
    <Svg {...p}>
        <rect x="3" y="4" width="18" height="18" rx="3" />
        <path d="M3 9h18M8 2v4M16 2v4" />
        <path d="M12 13v4M10 15h4" />
    </Svg>
)

/** Three-dot "more" glyph — filled circles, not a stroke icon. */
export const MoreIcon = ({ size = 22, className, style }: IconProps) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        stroke="none"
        className={className}
        style={style}
        aria-hidden="true"
    >
        <circle cx="5" cy="12" r="1.7" />
        <circle cx="12" cy="12" r="1.7" />
        <circle cx="19" cy="12" r="1.7" />
    </svg>
)

/** The Soupson mark: a smiling soup bowl in a tipped chef's hat. Same geometry as
 *  scripts/generate-icons.mjs, which renders the PNG icons; keep them in sync. */
export function Logo({ size = 40 }: { size?: number }) {
    const small = size < 36 // heavier lines, so they stay visible
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            style={{ flex: 'none' }}
            aria-hidden="true"
        >
            <rect
                x="2"
                y="2"
                width="96"
                height="96"
                rx="23"
                style={{ fill: 'var(--accent-fill)' }}
            />
            <g
                fill="none"
                strokeWidth={small ? 6 : 4.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ stroke: 'var(--brand)' }}
            >
                <path
                    transform="rotate(-8 50 57) translate(1 -1.2)"
                    d="M34.4 62 V48.7 A12.9 12.9 0 0 1 35.5 22.9 A16 16 0 0 1 64.5 22.9 A12.9 12.9 0 0 1 65.6 48.7 V62"
                />
                <path
                    strokeWidth={4.5}
                    style={{ fill: 'var(--brand)' }}
                    d="M19 57 H81 C81 76 68.5 87 50 87 C31.5 87 19 76 19 57 Z"
                />
                <g style={{ stroke: 'var(--accent-fill)' }}>
                    <path strokeWidth={small ? 7.5 : 5.4} d="M40 64.5 v2.2 M60 64.5 v2.2" />
                    <path strokeWidth={small ? 6 : 4.4} d="M42.5 72.5 C45 77.9 55 77.9 57.5 72.5" />
                </g>
            </g>
        </svg>
    )
}

/** Brand glyphs for social sign-in (full color, not currentColor). */
export const GoogleGlyph = ({ size = 20 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path
            fill="#4285F4"
            d="M22.5 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-2 3.2-4.9 3.2-7.9Z"
        />
        <path
            fill="#34A853"
            d="M12 23c2.9 0 5.4-1 7.2-2.6l-3.6-2.7c-1 .7-2.2 1-3.6 1-2.8 0-5.1-1.9-6-4.4H2.3v2.8A11 11 0 0 0 12 23Z"
        />
        <path fill="#FBBC05" d="M6 14.3a6.6 6.6 0 0 1 0-4.2V7.3H2.3a11 11 0 0 0 0 9.8L6 14.3Z" />
        <path
            fill="#EA4335"
            d="M12 5.4c1.6 0 3 .6 4.1 1.6l3.1-3.1A11 11 0 0 0 2.3 7.3L6 10.1c.9-2.6 3.2-4.7 6-4.7Z"
        />
    </svg>
)
export const AppleGlyph = ({ size = 19 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
        <path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-1-2.5-3.8Zm-2.3-7c.6-.8 1-1.9.9-3-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.8-1.2Z" />
    </svg>
)
