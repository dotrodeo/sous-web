import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import {
    Pressable,
    RefreshControl,
    ScrollView,
    SectionList,
    StyleSheet,
    Text,
    View,
} from 'react-native'
import { findByName, suggestItems } from '@shared/pantryHelper'
import type { PantryItem } from '@shared/types'
import { Icon } from '../components/Icon'
import { Badge, CardRow, SectionTitle } from '../components/Rows'
import { EmptyNote, IconButton, TabScreen } from '../components/Screen'
import { SearchField } from '../components/SearchField'
import { usePantry, usePullToRefresh } from '../lib/household'
import { toSections } from '../lib/sections'
import { fonts, useTheme } from '../theme'

/** The shopping list. Checked means in stock, so shopping keeps the pantry up to date. */
export function ListScreen() {
    const theme = useTheme()
    const pantry = usePantry()
    const { items } = pantry
    const pullToRefresh = usePullToRefresh()
    const [adding, setAdding] = useState('')

    const onList = useMemo(() => items.filter((it) => it.isInShoppingList), [items])
    const sections = useMemo(
        () =>
            toSections(
                [...onList].sort(
                    (a, b) =>
                        Number(a.isInStock) - Number(b.isInStock) || a.name.localeCompare(b.name),
                ),
            ),
        [onList],
    )
    const checked = onList.filter((it) => it.isInStock)
    const summary = !pantry.ready
        ? ' '
        : onList.length === 0
          ? 'nothing on the list'
          : `${onList.length} item${onList.length === 1 ? '' : 's'} · ${onList.length - checked.length} to buy`

    /** Puts what was typed on the list: a known item if there is one by that name. */
    const add = (known: PantryItem | undefined) => {
        const name = adding.trim()
        if (!name || !pantry.ready) return
        const wanted = { isInShoppingList: true, isInStock: false }
        if (known) pantry.update(known, wanted)
        else pantry.add(name, wanted)
        setAdding('')
    }

    return (
        <TabScreen
            title="list"
            summary={summary}
            actions={
                checked.length > 0 && (
                    <Pressable
                        accessibilityRole="button"
                        onPress={() => pantry.takeOffList(checked)}
                        style={styles.clear}
                    >
                        <Text style={[styles.clearText, { color: theme.onBrand }]}>
                            clear checked
                        </Text>
                    </Pressable>
                )
            }
        >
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
            <SearchField
                icon="add"
                placeholder="add to the list"
                value={adding}
                onChangeText={setAdding}
                editable={pantry.ready}
                returnKeyType="done"
                // Keeps the keyboard up, to add the next thing.
                submitBehavior="submit"
                onSubmitEditing={() => add(findByName(items, adding))}
            />
            {adding.trim() ? (
                <Suggestions items={items} typed={adding.trim()} onPick={add} />
            ) : (
                <SectionList
                    sections={sections}
                    keyExtractor={(item) => String(item.id)}
                    stickySectionHeadersEnabled={false}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    contentInsetAdjustmentBehavior="automatic"
                    contentContainerStyle={styles.content}
                    refreshControl={<RefreshControl {...pullToRefresh} />}
                    renderSectionHeader={({ section }) => (
                        <SectionTitle>{section.title}</SectionTitle>
                    )}
                    renderItem={({ item, index, section }) => (
                        <CardRow first={index === 0} last={index === section.data.length - 1}>
                            <ListItem
                                item={item}
                                onPress={() => pantry.update(item, { isInStock: !item.isInStock })}
                            />
                        </CardRow>
                    )}
                    ListEmptyComponent={<EmptyNote>your list is empty</EmptyNote>}
                />
            )}
        </TabScreen>
    )
}

function ListItem({ item, onPress }: { item: PantryItem; onPress: () => void }) {
    const theme = useTheme()
    const quantity = item.quantity?.trim()
    return (
        <>
            <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.isInStock }}
                accessibilityLabel={quantity ? `${item.name}, ${quantity}` : item.name}
                onPress={onPress}
                style={({ pressed }) => [styles.item, pressed && { opacity: 0.5 }]}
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
                    {item.isInStock && <Icon name="check" color="#fff" size={14} />}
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
                {quantity ? <Badge>{quantity}</Badge> : null}
            </Pressable>
            <IconButton
                icon="edit"
                label={`edit ${item.name}`}
                color={theme.ink40}
                onPress={() => router.push({ pathname: '/item', params: { id: item.id } })}
            />
        </>
    )
}

interface SuggestionsProps {
    items: PantryItem[]
    typed: string
    /** A known item, or undefined to add what was typed. */
    onPick: (item: PantryItem | undefined) => void
}

/** Things the household has bought before, and what was typed if it's new. */
function Suggestions({ items, typed, onPick }: SuggestionsProps) {
    const theme = useTheme()
    const known = suggestItems(items, typed)
    const isNew = !findByName(items, typed)
    const rows = [...known, ...(isNew ? [undefined] : [])]
    return (
        <ScrollView
            keyboardShouldPersistTaps="handled"
            contentInsetAdjustmentBehavior="automatic"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={[styles.content, { paddingTop: 14 }]}
        >
            {rows.map((item, index) => {
                const waiting = item?.isInShoppingList && !item.isInStock
                return (
                    <CardRow
                        key={item?.id ?? 'new'}
                        first={index === 0}
                        last={index === rows.length - 1}
                    >
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => onPick(item)}
                            style={({ pressed }) => [styles.item, pressed && { opacity: 0.5 }]}
                        >
                            <Icon
                                name={waiting ? 'cart' : 'add'}
                                color={waiting ? theme.ink40 : theme.accent}
                            />
                            <Text style={[styles.name, { color: theme.ink }]}>
                                {item?.name ?? `add “${typed}”`}
                            </Text>
                            {waiting && <Badge>on the list</Badge>}
                        </Pressable>
                    </CardRow>
                )
            })}
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    clear: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
    clearText: { fontFamily: fonts.medium, fontSize: 16 },
    track: { height: 5, flexDirection: 'row' },
    content: { paddingHorizontal: 16, paddingBottom: 24 },
    item: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 54,
        paddingLeft: 16,
        paddingRight: 8,
        paddingVertical: 8,
    },
    ring: {
        width: 26,
        height: 26,
        borderRadius: 13,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    name: { flex: 1, fontFamily: fonts.regular, fontSize: 18 },
})
