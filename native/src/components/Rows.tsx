import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { fonts, useTheme } from '../theme'

export function SectionTitle({ children }: { children: string }) {
    const theme = useTheme()
    return (
        <Text accessibilityRole="header" style={[styles.section, { color: theme.ink60 }]}>
            {children}
        </Text>
    )
}

/** One row of a rounded card made of rows. */
export function CardRow(props: { first: boolean; last: boolean; children: ReactNode }) {
    const theme = useTheme()
    return (
        <View
            style={[
                styles.row,
                { backgroundColor: theme.surface, borderColor: theme.line },
                props.first && styles.first,
                props.last && styles.last,
            ]}
        >
            {props.children}
        </View>
    )
}

export function Badge({ children }: { children: string }) {
    const theme = useTheme()
    return (
        <Text style={[styles.badge, { color: theme.ink60, backgroundColor: theme.chip }]}>
            {children}
        </Text>
    )
}

const styles = StyleSheet.create({
    section: { fontFamily: fonts.medium, fontSize: 16, marginTop: 14, marginBottom: 8 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 54,
        borderTopWidth: StyleSheet.hairlineWidth,
        overflow: 'hidden',
    },
    first: { borderTopWidth: 0, borderTopLeftRadius: 18, borderTopRightRadius: 18 },
    last: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },
    badge: {
        fontFamily: fonts.medium,
        fontSize: 14,
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 10,
        overflow: 'hidden',
    },
})
