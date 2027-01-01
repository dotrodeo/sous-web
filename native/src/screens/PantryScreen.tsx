import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { inPantry, isExpiringSoon, stockOf, toggleStock } from '@shared/pantryHelper'
import type { PantryItem, PantryItemPatch } from '@shared/types'
import { RoundButton } from '../components/Buttons'
import { Icon } from '../components/Icon'
import { Badge, CardRow, Mark, SectionTitle, Tile } from '../components/Rows'
import { EmptyNote, TabScreen } from '../components/Screen'
import { SearchField } from '../components/SearchField'
import { usePantry } from '../lib/household'
import { toSections } from '../lib/sections'
import { pressedStyle, size, space, type, useTheme } from '../theme'

const STOCK_LABEL = { in: 'in stock', low: 'running low', out: 'out' }

/** What's in the kitchen, plus staples that have run out. */
export function PantryScreen() {
    const pantry = usePantry()
    const [search, setSearch] = useState('')

    const shown = useMemo(() => inPantry(pantry.items, search), [pantry.items, search])
    const sections = useMemo(() => toSections(shown), [shown])
    const low = shown.filter((it) => stockOf(it) === 'low').length
    const expiring = shown.filter(isExpiringSoon).length
    const summary = pantry.ready
        ? [
              `${shown.length} item${shown.length === 1 ? '' : 's'}`,
              low && `${low} low`,
              expiring && `${expiring} expiring`,
          ]
              .filter(Boolean)
              .join(' · ')
        : ' '

    return (
        <TabScreen
            title="pantry"
            summary={summary}
            actions={
                pantry.ready && (
                    <RoundButton icon="add" label="add item" onPress={() => router.push('/item')} />
                )
            }
            sections={sections}
            keyExtractor={(item) => String(item.id)}
            renderSectionHeader={({ section }) => (
                <SectionTitle
                    icon={section.icon}
                    title={section.title}
                    count={section.data.length}
                />
            )}
            renderItem={({ item, index, section }) => (
                <CardRow first={index === 0} last={index === section.data.length - 1}>
                    <Row item={item} onChange={(patch) => pantry.update(item, patch)} />
                </CardRow>
            )}
            ListEmptyComponent={
                <EmptyNote>
                    {search.trim()
                        ? `nothing in your pantry matches “${search.trim()}”`
                        : 'nothing in stock. things you check off the list show up here.'}
                </EmptyNote>
            }
        >
            <SearchField
                icon="search"
                placeholder="search your pantry"
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
                returnKeyType="search"
            />
        </TabScreen>
    )
}

function Row({ item, onChange }: { item: PantryItem; onChange: (p: PantryItemPatch) => void }) {
    const theme = useTheme()
    const stock = stockOf(item)
    return (
        <>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${STOCK_LABEL[stock]}`}
                accessibilityHint={item.isInStock ? 'marks it out' : 'marks it in stock'}
                onPress={() => onChange(toggleStock(item))}
                style={({ pressed }) => [styles.stock, styles.first, pressed && pressedStyle]}
            >
                <Mark
                    fill={{ in: theme.stocked, low: theme.partial, out: undefined }[stock]}
                    color={stock === 'low' ? theme.onBrand : undefined}
                />
            </Pressable>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`edit ${item.name}`}
                onPress={() => router.push({ pathname: '/item', params: { id: item.id } })}
                style={({ pressed }) => [styles.body, pressed && pressedStyle]}
            >
                <Text style={[styles.name, { color: stock === 'out' ? theme.ink60 : theme.ink }]}>
                    {item.name}
                </Text>
                {stock === 'low' && <Badge tone="low">low</Badge>}
                {item.isInShoppingList && <Tile icon="cart" tone="accent" />}
                {isExpiringSoon(item) && <Tile icon="expiring" tone="alert" />}
            </Pressable>
            <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: item.isFavorite }}
                accessibilityLabel={`${item.name} is a staple`}
                onPress={() => onChange({ isFavorite: !item.isFavorite })}
                style={({ pressed }) => [styles.stock, pressed && pressedStyle]}
            >
                <Icon name="staple" size={20} color={item.isFavorite ? theme.accent : theme.out} />
            </Pressable>
        </>
    )
}

const styles = StyleSheet.create({
    stock: {
        width: size.tap,
        alignSelf: 'stretch',
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Starts the mark where the list's starts: the tap area reaches into the card's edge.
    first: { marginLeft: (size.mark - size.tap) / 2, marginRight: space.xxs },
    body: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        minHeight: size.row,
        paddingVertical: space.sm,
    },
    name: { ...type('body', 'medium'), flex: 1 },
})
