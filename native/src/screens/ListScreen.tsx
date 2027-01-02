import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { findByName, suggestItems } from '@shared/pantryHelper'
import type { PantryItem } from '@shared/types'
import { Button, IconButton } from '../components/Buttons'
import { Icon } from '../components/Icon'
import { Badge, CardRow, Mark, SectionTitle } from '../components/Rows'
import { EmptyNote, TabScreen } from '../components/Screen'
import { SearchField, type Field } from '../components/SearchField'
import { usePantry } from '../lib/household'
import { toSections } from '../lib/sections'
import { pressedStyle, radius, size, space, type, useTheme } from '../theme'

/** A category's items, or what matches the text being typed (no title). */
interface Section {
    key: string
    title?: string
    icon?: string
    data: (PantryItem | null)[]
}

/** The shopping list. Checked means in stock, so shopping keeps the pantry up to date. */
export function ListScreen() {
    const theme = useTheme()
    const pantry = usePantry()
    const { items } = pantry
    const [adding, setAdding] = useState('')
    const field = useRef<Field>(null)

    // The widget's add button opens the list ready to type.
    const { add: wantsAdd } = useLocalSearchParams<{ add?: string }>()
    useEffect(() => {
        if (!wantsAdd || !pantry.ready) return
        field.current?.focus()
        router.setParams({ add: undefined })
    }, [wantsAdd, pantry.ready])

    const onList = useMemo(() => items.filter((it) => it.isInShoppingList), [items])
    const sections = useMemo<Section[]>(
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
    const add = (known: PantryItem | null | undefined) => {
        const name = adding.trim()
        if (!name || !pantry.ready) return
        const wanted = { isInShoppingList: true, isInStock: false }
        if (known) pantry.update(known, wanted)
        else pantry.add(name, wanted)
        setAdding('')
    }

    const typed = adding.trim()
    // Things bought before, then what was typed if it's new.
    const suggestions: Section = {
        key: 'suggestions',
        data: [...suggestItems(items, typed), ...(findByName(items, typed) ? [] : [null])],
    }

    return (
        <TabScreen<PantryItem | null, Section>
            title="list"
            summary={summary}
            aside={
                checked.length > 0 && (
                    <Button
                        label="clear checked"
                        look="plain"
                        shape="inline"
                        icon="trash"
                        onPress={() => pantry.takeOffList(checked)}
                    />
                )
            }
            sections={typed ? [suggestions] : sections}
            keyExtractor={(item) => String(item?.id ?? 'new')}
            renderSectionHeader={({ section }) =>
                section.title ? (
                    <SectionTitle
                        icon={section.icon ?? ''}
                        title={section.title}
                        count={section.data.length}
                    />
                ) : (
                    <View style={{ height: space.lg }} />
                )
            }
            renderItem={({ item, index, section }) => (
                <CardRow first={index === 0} last={index === section.data.length - 1}>
                    {item && !typed ? (
                        <ListItem
                            item={item}
                            onPress={() => pantry.update(item, { isInStock: !item.isInStock })}
                        />
                    ) : (
                        <Suggestion item={item} typed={typed} onPress={() => add(item)} />
                    )}
                </CardRow>
            )}
            ListEmptyComponent={<EmptyNote>your list is empty</EmptyNote>}
        >
            <SearchField
                ref={field}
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
            {onList.length > 0 && (
                <View style={[styles.track, { backgroundColor: theme.chip }]}>
                    <View
                        style={{
                            width: `${(checked.length / onList.length) * 100}%`,
                            borderRadius: radius.pill,
                            backgroundColor: theme.accentFill,
                        }}
                    />
                </View>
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
                style={({ pressed }) => [
                    styles.item,
                    item.isInStock && { opacity: 0.5 },
                    pressed && pressedStyle,
                ]}
            >
                <Mark fill={item.isInStock ? theme.accentFill : undefined} />
                <Text
                    style={[
                        styles.name,
                        { color: theme.ink },
                        item.isInStock && {
                            color: theme.ink60,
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

interface SuggestionProps {
    /** Something the household has bought before, or null to add what was typed. */
    item: PantryItem | null
    typed: string
    onPress: () => void
}

function Suggestion({ item, typed, onPress }: SuggestionProps) {
    const theme = useTheme()
    const waiting = item?.isInShoppingList && !item.isInStock
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            style={({ pressed }) => [styles.item, pressed && pressedStyle]}
        >
            <Icon name={waiting ? 'cart' : 'add'} color={waiting ? theme.ink40 : theme.accent} />
            <Text style={[styles.name, { color: theme.ink }]}>
                {item?.name ?? `add “${typed}”`}
            </Text>
            {waiting && <Badge>on the list</Badge>}
        </Pressable>
    )
}

const styles = StyleSheet.create({
    track: {
        height: 8,
        flexDirection: 'row',
        marginTop: space.lg,
        borderRadius: radius.pill,
        overflow: 'hidden',
    },
    item: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: size.row,
        paddingRight: space.sm,
        paddingVertical: space.sm,
    },
    name: { ...type('body', 'medium'), flex: 1 },
})
