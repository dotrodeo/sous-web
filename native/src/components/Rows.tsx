import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { radius, shadow, size, space, type, useTheme } from '../theme'
import { Icon, type IconName } from './Icon'

export function SectionTitle(props: { icon: string; title: string; count: number }) {
    const theme = useTheme()
    return (
        <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={props.title}
            style={styles.section}
        >
            <Text style={styles.emoji}>{props.icon}</Text>
            <Text style={[styles.sectionText, { color: theme.ink60 }]}>{props.title}</Text>
            <Text style={[styles.count, { color: theme.ink40 }]}>{props.count}</Text>
        </View>
    )
}

/** One row of a rounded card made of rows. */
export function CardRow(props: { first: boolean; last: boolean; children: ReactNode }) {
    const theme = useTheme()
    return (
        <View
            style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.line },
                props.first && styles.first,
                props.last && styles.last,
            ]}
        >
            <View
                style={[
                    styles.row,
                    { borderColor: theme.line },
                    !props.first && { borderTopWidth: 1 },
                ]}
            >
                {props.children}
            </View>
        </View>
    )
}

/** The circle that says checked, in stock or low by its color; empty without one. */
export function Mark({ fill, color }: { fill?: string; color?: string }) {
    const theme = useTheme()
    return (
        <View
            style={[
                styles.mark,
                { borderColor: theme.out },
                fill !== undefined && { borderWidth: 0, backgroundColor: fill },
            ]}
        >
            {fill !== undefined && <Icon name="check" size={12} color={color ?? theme.onAccent} />}
        </View>
    )
}

/** A short fact about a row: a quantity, or 'low' in yellow. */
export function Badge({ children, tone }: { children: string; tone?: 'low' }) {
    const theme = useTheme()
    return (
        <Text
            style={[
                styles.badge,
                tone === 'low'
                    ? [styles.low, { color: theme.onBrand, backgroundColor: theme.partial }]
                    : { color: theme.ink60, backgroundColor: theme.chip },
            ]}
        >
            {children}
        </Text>
    )
}

/** An icon on a soft square: on the list, or expiring. */
export function Tile({ icon, tone }: { icon: IconName; tone: 'accent' | 'alert' }) {
    const theme = useTheme()
    return (
        <View
            style={[
                styles.tile,
                { backgroundColor: tone === 'alert' ? theme.alertSoft : theme.accentSoft },
            ]}
        >
            <Icon name={icon} size={16} color={tone === 'alert' ? theme.alert : theme.accent} />
        </View>
    )
}

const styles = StyleSheet.create({
    section: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: space.xs,
        paddingTop: space.xxl,
        paddingBottom: space.md,
    },
    emoji: type('title'),
    sectionText: type('body', 'semibold'),
    count: type('small', 'medium'),
    card: {
        borderLeftWidth: 1,
        borderRightWidth: 1,
        paddingLeft: space.lg,
        paddingRight: space.sm,
    },
    first: {
        borderTopWidth: 1,
        borderTopLeftRadius: radius.card,
        borderTopRightRadius: radius.card,
    },
    last: {
        borderBottomWidth: 1,
        borderBottomLeftRadius: radius.card,
        borderBottomRightRadius: radius.card,
        boxShadow: shadow.card,
    },
    row: { flexDirection: 'row', alignItems: 'center', minHeight: size.row },
    mark: {
        width: size.mark,
        height: size.mark,
        borderRadius: radius.pill,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badge: {
        ...type('small', 'semibold'),
        paddingHorizontal: space.md,
        paddingVertical: space.xs,
        borderRadius: radius.pill,
        overflow: 'hidden',
    },
    low: { ...type('caption', 'bold'), paddingHorizontal: space.sm, paddingVertical: space.xxs },
    tile: {
        width: size.tile,
        height: size.tile,
        borderRadius: radius.small,
        alignItems: 'center',
        justifyContent: 'center',
    },
})
