import { router, useIsFocused } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState, type ReactNode } from 'react'
import {
    Platform,
    RefreshControl,
    SectionList,
    StyleSheet,
    Text,
    View,
    type SectionListProps,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useOnline } from '../lib/device'
import { useHousehold, usePantry, usePullToRefresh, useUnsentChanges } from '../lib/household'
import { radius, shadow, size, space, type, useTheme } from '../theme'
import { RoundButton } from './Buttons'

/** How far the header's buttons hang below the yellow, and how deep its curve is. */
const HANG = 9
const CURVE = 44

interface TabScreenProps<Item, Section> extends Omit<
    SectionListProps<Item, Section>,
    'ListHeaderComponent'
> {
    title: string
    summary: string
    /** At the end of the summary's line. */
    aside?: ReactNode
    /** Round buttons that hang from the yellow header, next to settings. */
    actions?: ReactNode
    /** Under the title: search, progress. */
    children: ReactNode
}

/** A tab: the curved yellow header, the title, and a list that they scroll away with. */
export function TabScreen<Item, Section>({
    title,
    summary,
    aside,
    actions,
    children,
    ...list
}: TabScreenProps<Item, Section>) {
    const theme = useTheme()
    const insets = useSafeAreaInsets()
    const focused = useIsFocused()
    const pullToRefresh = usePullToRefresh()
    const [scrolled, setScrolled] = useState(false)
    // iPhone insets the list itself (contentInsetAdjustmentBehavior), past the status bar
    // and the tab bar.
    const ios = Platform.OS === 'ios'
    return (
        <View style={{ flex: 1, backgroundColor: theme.canvas }}>
            <SectionList
                stickySectionHeadersEnabled={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                contentInsetAdjustmentBehavior="automatic"
                automaticallyAdjustKeyboardInsets
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl {...pullToRefresh} />}
                scrollEventThrottle={32}
                onScroll={({ nativeEvent: { contentInset, contentOffset } }) => {
                    const offset = contentOffset.y + (ios ? contentInset.top : 0)
                    setScrolled(offset > size.round)
                }}
                {...list}
                // An element, not a component, so that a field in it keeps its focus.
                ListHeaderComponent={
                    <View style={styles.header}>
                        <View
                            style={[
                                styles.actions,
                                { paddingTop: (ios ? 0 : insets.top) + space.md },
                            ]}
                        >
                            <View style={[styles.yellow, { backgroundColor: theme.brand }]} />
                            <View style={[styles.curve, { backgroundColor: theme.brand }]} />
                            <RoundButton
                                icon="settings"
                                label="settings"
                                kind="surface"
                                onPress={() => router.push('/settings')}
                            />
                            {actions}
                        </View>
                        <Text
                            accessibilityRole="header"
                            style={[styles.title, { color: theme.ink }]}
                        >
                            {title}
                        </Text>
                        <View style={styles.line}>
                            <Text style={[styles.summary, { color: theme.ink60 }]}>{summary}</Text>
                            {aside}
                        </View>
                        {children}
                    </View>
                }
            />
            {/* Keeps the clock readable once the header has scrolled away. */}
            {scrolled && (
                <View
                    style={[
                        styles.statusBar,
                        { height: insets.top, backgroundColor: theme.canvas },
                    ]}
                />
            )}
            {focused && <StatusBar style={scrolled ? 'auto' : 'dark'} />}
            <SyncNote />
        </View>
    )
}

/** Says when the phone is offline, or changes are still on their way. */
function SyncNote() {
    const theme = useTheme()
    const insets = useSafeAreaInsets()
    const online = useOnline()
    const waiting = useUnsentChanges()
    if (online !== false && waiting === 0) return null
    const offline = online === false
    const changes = `${waiting} change${waiting === 1 ? '' : 's'}`
    return (
        <View pointerEvents="none" style={[styles.syncPlace, { top: insets.top + space.sm }]}>
            <Text
                accessibilityLiveRegion="polite"
                style={[
                    styles.sync,
                    {
                        color: theme.onAccent,
                        backgroundColor: offline ? theme.inverse : theme.accentFill,
                    },
                ]}
            >
                {offline
                    ? waiting
                        ? `offline · ${changes} waiting`
                        : 'offline · saved data'
                    : `syncing ${changes}…`}
            </Text>
        </View>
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
    return (
        <Text
            style={[
                styles.empty,
                {
                    color: theme.ink60,
                    backgroundColor: theme.surface,
                    borderColor: theme.line,
                },
            ]}
        >
            {text}
        </Text>
    )
}

const styles = StyleSheet.create({
    content: { paddingHorizontal: space.lg, paddingBottom: space.xxl },
    header: { zIndex: 1 },
    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: space.md,
        paddingHorizontal: space.xs,
        marginBottom: space.md,
    },
    // Runs far above the header, so the status bar and a pull past the top are yellow too.
    yellow: {
        position: 'absolute',
        left: -space.lg,
        right: -space.lg,
        top: -1000,
        bottom: HANG + CURVE,
    },
    curve: {
        position: 'absolute',
        left: -space.lg,
        right: -space.lg,
        bottom: HANG,
        height: CURVE * 2,
        borderRadius: '50%',
    },
    title: type('page', 'bold'),
    line: { flexDirection: 'row', alignItems: 'center', minHeight: size.tap },
    summary: { ...type('small'), flex: 1 },
    statusBar: { position: 'absolute', top: 0, left: 0, right: 0 },
    syncPlace: { position: 'absolute', left: space.lg },
    sync: {
        ...type('small', 'semibold'),
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        borderRadius: radius.pill,
        overflow: 'hidden',
        boxShadow: shadow.floating,
    },
    empty: {
        ...type('body'),
        textAlign: 'center',
        marginTop: space.xxl,
        paddingHorizontal: space.xxl,
        paddingVertical: space.page,
        borderWidth: 1,
        borderRadius: radius.sheet,
        overflow: 'hidden',
    },
})
