import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native'
import { inPantry, isExpiringSoon, stockOf, toggleStock } from '@shared/pantryHelper'
import type { PantryItem, PantryItemPatch } from '@shared/types'
import { Icon } from '../components/Icon'
import { Badge, CardRow, SectionTitle } from '../components/Rows'
import { EmptyNote, IconButton, TabScreen } from '../components/Screen'
import { SearchField } from '../components/SearchField'
import { usePantry, usePullToRefresh } from '../lib/household'
import { toSections } from '../lib/sections'
import { fonts, useTheme } from '../theme'

const STOCK_LABEL = { in: 'in stock', low: 'running low', out: 'out' }

/** What's in the kitchen, plus staples that have run out. */
export function PantryScreen() {
    const theme = useTheme()
    const pantry = usePantry()
    const pullToRefresh = usePullToRefresh()
    const [search, setSearch] = useState('')

    const shown = useMemo(() => inPantry(pantry.items, search), [pantry.items, search])
    const sections = useMemo(() => toSections(shown), [shown])
    const low = shown.filter((it) => stockOf(it) === 'low').length
    const summary = pantry.ready
        ? `${shown.length} item${shown.length === 1 ? '' : 's'}${low ? ` · ${low} low` : ''}`
        : ' '

    return (
        <TabScreen
            title="pantry"
            summary={summary}
            actions={
                pantry.ready && (
                    <IconButton
                        icon="add"
                        label="add item"
                        color={theme.onBrand}
                        onPress={() => router.push('/item')}
                    />
                )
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
            <SectionList
                sections={sections}
                keyExtractor={(item) => String(item.id)}
                stickySectionHeadersEnabled={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                contentInsetAdjustmentBehavior="automatic"
                automaticallyAdjustKeyboardInsets
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl {...pullToRefresh} />}
                renderSectionHeader={({ section }) => <SectionTitle>{section.title}</SectionTitle>}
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
                style={({ pressed }) => [styles.stock, pressed && { opacity: 0.5 }]}
            >
                <View
                    style={[
                        styles.dot,
                        { borderColor: theme.ink40 },
                        stock !== 'out' && {
                            borderWidth: 0,
                            backgroundColor: stock === 'low' ? theme.low : theme.stocked,
                        },
                    ]}
                >
                    {stock !== 'out' && (
                        <Icon
                            name="check"
                            size={13}
                            color={stock === 'low' ? theme.onBrand : '#fff'}
                        />
                    )}
                </View>
            </Pressable>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`edit ${item.name}`}
                onPress={() => router.push({ pathname: '/item', params: { id: item.id } })}
                style={({ pressed }) => [styles.body, pressed && { opacity: 0.5 }]}
            >
                <Text style={[styles.name, { color: stock === 'out' ? theme.ink60 : theme.ink }]}>
                    {item.name}
                </Text>
                {stock === 'low' && <Badge>low</Badge>}
                {item.isInShoppingList && <Icon name="cart" size={18} color={theme.ink40} />}
                {isExpiringSoon(item) && <Icon name="expiring" size={18} color={theme.alert} />}
            </Pressable>
            <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: item.isFavorite }}
                accessibilityLabel={`${item.name} is a staple`}
                onPress={() => onChange({ isFavorite: !item.isFavorite })}
                style={({ pressed }) => [styles.stock, pressed && { opacity: 0.5 }]}
            >
                <Icon
                    name="staple"
                    size={20}
                    color={item.isFavorite ? theme.accent : theme.ink40}
                />
            </Pressable>
        </>
    )
}

const styles = StyleSheet.create({
    content: { paddingHorizontal: 16, paddingBottom: 24 },
    stock: { width: 52, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
    dot: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    body: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 54,
        paddingVertical: 8,
    },
    name: { flex: 1, fontFamily: fonts.regular, fontSize: 18 },
})
