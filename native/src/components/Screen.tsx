import { router } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useOnline } from '../lib/device'
import { useHousehold, usePantry, useUnsentChanges } from '../lib/household'
import { fonts, useTheme } from '../theme'
import { Icon } from './Icon'

interface TabScreenProps {
    title: string
    summary: string
    /** Extra controls on the right of the header. */
    actions?: ReactNode
    children: ReactNode
}

/** A tab: the yellow header, and a note when offline or syncing. */
export function TabScreen({ title, summary, actions, children }: TabScreenProps) {
    const theme = useTheme()
    const insets = useSafeAreaInsets()
    return (
        <View style={{ flex: 1, backgroundColor: theme.canvas }}>
            <View
                style={[
                    styles.header,
                    { paddingTop: insets.top + 8, backgroundColor: theme.brand },
                ]}
            >
                <View style={{ flex: 1 }}>
                    <Text
                        accessibilityRole="header"
                        style={[styles.title, { color: theme.onBrand }]}
                    >
                        {title}
                    </Text>
                    <Text style={[styles.summary, { color: theme.onBrand }]}>{summary}</Text>
                </View>
                {actions}
                <IconButton
                    icon="settings"
                    label="settings"
                    color={theme.onBrand}
                    onPress={() => router.push('/settings')}
                />
            </View>
            <SyncBar />
            {children}
        </View>
    )
}

interface IconButtonProps {
    icon: Parameters<typeof Icon>[0]['name']
    label: string
    color: string
    onPress: () => void
    size?: number
}

export function IconButton({ icon, label, color, onPress, size }: IconButtonProps) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.5 }]}
        >
            <Icon name={icon} color={color} size={size} />
        </Pressable>
    )
}

/** Says when the phone is offline, or changes are still on their way. */
function SyncBar() {
    const theme = useTheme()
    const online = useOnline()
    const waiting = useUnsentChanges()
    if (online !== false && waiting === 0) return null
    const changes = `${waiting} change${waiting === 1 ? '' : 's'}`
    return (
        <Text
            accessibilityLiveRegion="polite"
            style={[styles.sync, { backgroundColor: theme.inverse }]}
        >
            {online === false
                ? waiting
                    ? `offline · ${changes} waiting to sync`
                    : 'offline · showing saved data'
                : `syncing ${changes}…`}
        </Text>
    )
}

/** What to say in place of the pantry's items when there are none to show. */
export function EmptyNote({ children }: { children: string }) {
    const theme = useTheme()
    const online = useOnline()
    const { user, household } = useHousehold()
    const { query } = usePantry()
    let text = children
    if (user.data && !household) {
        text = 'you’re not in a household yet. create or join one in sous on the web.'
    } else if (!query.data) {
        if (online === false) text = 'this will load once you’re back online'
        else if (user.isError || query.isError) text = 'couldn’t load. pull down to try again.'
        else text = 'loading…'
    }
    return <Text style={[styles.empty, { color: theme.ink60 }]}>{text}</Text>
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingLeft: 20,
        paddingRight: 8,
        paddingBottom: 12,
    },
    title: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 46 },
    summary: { fontFamily: fonts.regular, fontSize: 16 },
    iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    sync: {
        fontFamily: fonts.medium,
        fontSize: 14,
        color: '#fff',
        textAlign: 'center',
        paddingVertical: 8,
    },
    empty: {
        fontFamily: fonts.regular,
        fontSize: 17,
        textAlign: 'center',
        marginTop: 64,
        marginHorizontal: 32,
    },
})
