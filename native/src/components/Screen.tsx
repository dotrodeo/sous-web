import { router } from 'expo-router'
import { useState, type ReactNode } from 'react'
import {
    Platform,
    RefreshControl,
    SectionList,
    StyleSheet,
    Text,
    View,
    type ScrollViewProps,
    type SectionListProps,
} from 'react-native'
import Animated, { useAnimatedRef } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useOnline } from '../lib/device'
import { useHousehold, usePantry, usePullToRefresh } from '../lib/household'
import { useStatusBar } from '../lib/statusBar'
import { radius, size, space, type, useTheme } from '../theme'
import { RoundButton } from './Buttons'
import { ScrollContext } from './scroll'

/** How far the header's buttons hang below the yellow, and how deep its curve is. */
const HANG = 9
const CURVE = 44

interface TabScreenProps<Item, Section> extends Omit<
    Partial<SectionListProps<Item, Section>>,
    'ListHeaderComponent'
> {
    title: string
    summary: string
    /** A screen over the tabs, with a button back to them. Its title may be long. */
    pushed?: boolean
    /** At the end of the summary's line. */
    aside?: ReactNode
    /** Round buttons that hang from the yellow header. */
    actions?: ReactNode
    /** Under the title: search, progress, or everything on a screen without a list. */
    children: ReactNode
}

/** A full screen: the curved yellow header and the title, with a list (`sections`) or not. They
 *  scroll away together. */
export function TabScreen<Item, Section>({
    title,
    summary,
    pushed,
    aside,
    actions,
    children,
    sections,
    ...list
}: TabScreenProps<Item, Section>) {
    const theme = useTheme()
    const insets = useSafeAreaInsets()
    const pullToRefresh = usePullToRefresh()
    const scroll = useAnimatedRef<Animated.ScrollView>()
    const [scrolled, setScrolled] = useState(false)
    useStatusBar(scrolled ? 'auto' : 'dark', !pushed)
    // iPhone insets the list itself (contentInsetAdjustmentBehavior), past the status bar
    // and the tab bar.
    const ios = Platform.OS === 'ios'
    const top = (ios ? 0 : insets.top) + space.md
    const scrolling = {
        keyboardShouldPersistTaps: 'handled',
        keyboardDismissMode: 'on-drag',
        contentInsetAdjustmentBehavior: 'automatic',
        automaticallyAdjustKeyboardInsets: true,
        contentContainerStyle: styles.content,
        refreshControl: <RefreshControl {...pullToRefresh} />,
        scrollEventThrottle: 32,
        onScroll: ({ nativeEvent: { contentInset, contentOffset } }) => {
            const offset = contentOffset.y + (ios ? contentInset.top : 0)
            setScrolled(offset > size.round)
        },
    } satisfies ScrollViewProps
    const header = (
        <View style={styles.header}>
            <View
                style={[
                    styles.actions,
                    // The same height with and without buttons.
                    { paddingTop: top, minHeight: top + size.round },
                ]}
            >
                <View style={[styles.yellow, { backgroundColor: theme.brand }]} />
                <View style={[styles.curve, { backgroundColor: theme.brand }]} />
                {pushed && (
                    <RoundButton
                        icon="back"
                        label="back"
                        kind="surface"
                        onPress={() => router.back()}
                    />
                )}
                <View style={{ flex: 1 }} />
                {actions}
            </View>
            <Text
                accessibilityRole="header"
                style={[pushed ? styles.longTitle : styles.title, { color: theme.ink }]}
            >
                {title}
            </Text>
            <View style={styles.line}>
                <Text style={[styles.summary, { color: theme.ink60 }]}>{summary}</Text>
                {aside}
            </View>
            <ScrollContext value={scroll}>{children}</ScrollContext>
        </View>
    )
    return (
        <View style={{ flex: 1, backgroundColor: theme.canvas }}>
            {sections ? (
                <SectionList
                    stickySectionHeadersEnabled={false}
                    {...scrolling}
                    {...list}
                    sections={sections}
                    // An element, not a component, so that a field in it keeps its focus.
                    ListHeaderComponent={header}
                />
            ) : (
                <Animated.ScrollView ref={scroll} {...scrolling}>
                    {header}
                </Animated.ScrollView>
            )}
            {/* Keeps the clock readable once the header has scrolled away. */}
            {scrolled && (
                <View
                    style={[
                        styles.statusBar,
                        { height: insets.top, backgroundColor: theme.canvas },
                    ]}
                />
            )}
        </View>
    )
}

interface EmptyNoteProps {
    /** What would be shown; the pantry unless given. */
    query?: { data?: unknown; isError: boolean }
    children: string
}

/** What to say when there's nothing to show, or nothing loaded yet. */
export function EmptyNote({ children, ...props }: EmptyNoteProps) {
    const theme = useTheme()
    const online = useOnline()
    const { user, household } = useHousehold()
    const pantry = usePantry()
    const query = props.query ?? pantry.query
    let text = children
    if (user.data && !household) {
        text = 'you’re not in a household yet. create or join one in soupson on the web.'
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
    longTitle: type('display', 'bold'),
    line: { flexDirection: 'row', alignItems: 'center', minHeight: size.tap },
    summary: { ...type('small'), flex: 1 },
    statusBar: { position: 'absolute', top: 0, left: 0, right: 0 },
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
