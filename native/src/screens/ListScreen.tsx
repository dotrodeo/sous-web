import { useClerk } from '@clerk/expo'
import { useMemo, useState } from 'react'
import { Alert, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { groupByCategory } from '@shared/pantryHelper'
import type { PantryItem } from '@shared/types'
import { useOnline } from '../lib/device'
import {
    useHousehold,
    useHouseholdEvents,
    useListClear,
    useListPatch,
    usePantry,
    useUnsentChanges,
} from '../lib/household'
import { fonts, useTheme } from '../theme'

/** The shopping list, as in the web app's "shop" mode: checked means in stock. */
export function ListScreen() {
    const theme = useTheme()
    const insets = useSafeAreaInsets()
    const online = useOnline()
    const { user, household } = useHousehold()
    const pantryQuery = usePantry(household?.id)
    const patch = useListPatch()
    const clear = useListClear()
    // Reconnects as soon as the connection is back, rather than after a wait.
    useHouseholdEvents(online === false ? undefined : household?.id)

    const pantry = pantryQuery.data
    const onList = useMemo(
        () => (pantry?.pantryItems ?? []).filter((it) => it.isInShoppingList),
        [pantry],
    )
    const sections = useMemo(
        () =>
            groupByCategory(
                [...onList].sort(
                    (a, b) =>
                        Number(a.isInStock) - Number(b.isInStock) || a.name.localeCompare(b.name),
                ),
            ).map((group) => ({
                key: String(group.category?.id ?? 'none'),
                title: `${group.category?.icon ?? '🗂️'}  ${group.name}`,
                data: group.pantryItems,
            })),
        [onList],
    )
    const checked = onList.filter((it) => it.isInStock)

    const [refreshing, setRefreshing] = useState(false)
    const refresh = async () => {
        setRefreshing(true)
        await Promise.all([user.refetch(), pantryQuery.refetch()])
        setRefreshing(false)
    }

    const toggle = (item: PantryItem) => {
        if (!pantry || !household) return
        patch.mutate({
            householdId: household.id,
            pantryId: pantry.id,
            patch: { id: item.id, name: item.name, isInStock: !item.isInStock },
        })
    }
    const clearChecked = () => {
        if (!pantry || !household || checked.length === 0) return
        clear.mutate({
            householdId: household.id,
            pantryId: pantry.id,
            itemIds: checked.map((it) => it.id),
        })
    }

    const failed = !pantry && (user.isError || pantryQuery.isError)
    const noHousehold = user.data != null && !household
    const summary = !pantry
        ? ' '
        : onList.length === 0
          ? 'nothing on the list'
          : `${onList.length} item${onList.length === 1 ? '' : 's'} · ${onList.length - checked.length} to buy`

    return (
        <View style={{ flex: 1, backgroundColor: theme.canvas }}>
            <View
                style={[
                    styles.header,
                    { paddingTop: insets.top + 12, backgroundColor: theme.brand },
                ]}
            >
                <View style={{ flex: 1 }}>
                    <Text
                        accessibilityRole="header"
                        style={[styles.title, { color: theme.onBrand }]}
                    >
                        list
                    </Text>
                    <Text style={[styles.summary, { color: theme.onBrand }]}>{summary}</Text>
                </View>
                {checked.length > 0 && (
                    <Pressable
                        accessibilityRole="button"
                        onPress={clearChecked}
                        style={styles.clear}
                    >
                        <Text style={[styles.clearText, { color: theme.onBrand }]}>
                            clear checked
                        </Text>
                    </Pressable>
                )}
            </View>
            {onList.length > 0 && (
                <View style={[styles.track, { backgroundColor: theme.line }]}>
                    <View
                        style={{
                            width: `${(checked.length / onList.length) * 100}%`,
                            backgroundColor: theme.stocked,
                        }}
                    />
                </View>
            )}
            <SyncBar />

            <SectionList
                sections={sections}
                keyExtractor={(item) => String(item.id)}
                stickySectionHeadersEnabled={false}
                contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
                renderSectionHeader={({ section }) => (
                    <Text style={[styles.section, { color: theme.ink60 }]}>{section.title}</Text>
                )}
                renderItem={({ item, index, section }) => (
                    <Row
                        item={item}
                        first={index === 0}
                        last={index === section.data.length - 1}
                        onPress={() => toggle(item)}
                    />
                )}
                ListEmptyComponent={
                    <Text style={[styles.empty, { color: theme.ink60 }]}>
                        {noHousehold
                            ? 'you’re not in a household yet. create or join one in sous on the web.'
                            : failed
                              ? 'couldn’t load your list. pull down to try again.'
                              : pantry
                                ? 'your list is empty'
                                : online === false
                                  ? 'your list will load once you’re back online'
                                  : 'loading your list…'}
                    </Text>
                }
                ListFooterComponent={<SignOut />}
            />
        </View>
    )
}

function Row(props: { item: PantryItem; first: boolean; last: boolean; onPress: () => void }) {
    const { item, first, last, onPress } = props
    const theme = useTheme()
    const quantity = item.quantity?.trim()
    return (
        <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.isInStock }}
            accessibilityLabel={quantity ? `${item.name}, ${quantity}` : item.name}
            onPress={onPress}
            style={({ pressed }) => [
                styles.row,
                { backgroundColor: pressed ? theme.chip : theme.surface, borderColor: theme.line },
                first && styles.rowFirst,
                last && styles.rowLast,
            ]}
        >
            <View
                style={[
                    styles.ring,
                    { borderColor: theme.ink40 },
                    item.isInStock && {
                        borderColor: theme.stocked,
                        backgroundColor: theme.stocked,
                    },
                ]}
            >
                {item.isInStock && <Text style={styles.tick}>✓</Text>}
            </View>
            <Text
                style={[
                    styles.name,
                    { color: theme.ink },
                    item.isInStock && {
                        color: theme.ink40,
                        textDecorationLine: 'line-through',
                    },
                ]}
            >
                {item.name}
            </Text>
            {quantity ? (
                <Text
                    style={[styles.quantity, { color: theme.ink60, backgroundColor: theme.chip }]}
                >
                    {quantity}
                </Text>
            ) : null}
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

function SignOut() {
    const theme = useTheme()
    const clerk = useClerk()
    const online = useOnline()
    const waiting = useUnsentChanges()

    const signOut = () => {
        if (online === false) {
            Alert.alert('you’re offline', 'signing out needs a connection.')
            return
        }
        const lost = waiting ? 'changes that haven’t synced yet will be lost.' : undefined
        Alert.alert('sign out?', lost, [
            { text: 'cancel', style: 'cancel' },
            {
                text: 'sign out',
                style: 'destructive',
                onPress: () => {
                    clerk
                        .signOut()
                        .catch(() => Alert.alert('couldn’t sign out', 'try again in a moment.'))
                },
            },
        ])
    }
    return (
        <Pressable accessibilityRole="button" onPress={signOut} style={styles.signOut}>
            <Text style={[styles.signOutText, { color: theme.ink60 }]}>sign out</Text>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: 20,
        paddingBottom: 16,
    },
    title: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 46 },
    summary: { fontFamily: fonts.regular, fontSize: 16 },
    clear: { minHeight: 44, justifyContent: 'center' },
    clearText: { fontFamily: fonts.medium, fontSize: 16 },
    track: { height: 5, flexDirection: 'row' },
    sync: {
        fontFamily: fonts.medium,
        fontSize: 14,
        color: '#fff',
        textAlign: 'center',
        paddingVertical: 8,
    },
    section: { fontFamily: fonts.medium, fontSize: 16, marginTop: 14, marginBottom: 8 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 56,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    rowFirst: { borderTopWidth: 0, borderTopLeftRadius: 18, borderTopRightRadius: 18 },
    rowLast: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },
    ring: {
        width: 26,
        height: 26,
        borderRadius: 13,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tick: { color: '#fff', fontSize: 14, fontWeight: '700' },
    name: { flex: 1, fontFamily: fonts.regular, fontSize: 18 },
    quantity: {
        fontFamily: fonts.medium,
        fontSize: 14,
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 10,
        overflow: 'hidden',
    },
    empty: { fontFamily: fonts.regular, fontSize: 17, textAlign: 'center', marginTop: 64 },
    signOut: { minHeight: 44, marginTop: 32, alignItems: 'center', justifyContent: 'center' },
    signOutText: { fontFamily: fonts.medium, fontSize: 15 },
})
