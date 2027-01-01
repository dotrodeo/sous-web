import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, StyleSheet, Switch, Text, View } from 'react-native'
import { findByName, stockOf, type Stock } from '@shared/pantryHelper'
import type { PantryItem, PantryItemPatch } from '@shared/types'
import { Button } from '../components/Buttons'
import { DateField } from '../components/DateField'
import { Chip, Field, Label, Segmented, SettingRow } from '../components/Form'
import { Sheet } from '../components/Sheet'
import { changedFields } from '../lib/changedFields'
import { toDay, toExpiry } from '../lib/days'
import { useOnline } from '../lib/device'
import { usePantry } from '../lib/household'
import { space, type, useTheme } from '../theme'

const STOCK = ['in', 'low', 'out'] as const

/** Edits the pantry item in the `id` parameter, or adds one without it. */
export function ItemScreen() {
    const { id } = useLocalSearchParams<{ id?: string }>()
    const { items } = usePantry()
    const item = id ? items.find((it) => it.id === Number(id)) : undefined
    // The form keeps what it opened with: the item can change under it, or get its real id.
    const [opened] = useState(item)
    return <ItemForm item={item ?? opened} />
}

function ItemForm({ item }: { item: PantryItem | undefined }) {
    const theme = useTheme()
    const pantry = usePantry()
    const online = useOnline()
    const [name, setName] = useState(item?.name ?? '')
    const [quantity, setQuantity] = useState(item?.quantity ?? '')
    const [categoryId, setCategoryId] = useState(item?.categoryId ?? null)
    const [stock, setStock] = useState<Stock>(item ? stockOf(item) : 'in')
    const [staple, setStaple] = useState(item?.isFavorite ?? false)
    const [onList, setOnList] = useState(item?.isInShoppingList ?? false)
    const [expires, setExpires] = useState(toDay(item?.expiresAt))

    // Another item with this name would be a duplicate.
    const same = findByName(pantry.items, name)
    const taken = same != null && same.id !== item?.id

    const save = () => {
        const patch: PantryItemPatch = {
            name: name.trim(),
            quantity: quantity.trim() || null,
            isInStock: stock !== 'out',
            isLow: stock === 'low',
            isFavorite: staple,
            isInShoppingList: onList,
            expiresAt: stock === 'out' ? null : toExpiry(expires),
            ...(categoryId != null ? { categoryId } : {}),
        }
        // Only what was changed here, so it doesn't undo someone else's change to the rest.
        if (item) pantry.update(item, changedFields(item, patch))
        else pantry.add(name, patch)
        router.back()
    }

    const remove = () => {
        if (!item) return
        if (online === false || item.id < 0) {
            Alert.alert('can’t delete yet', 'deleting needs a connection.')
            return
        }
        Alert.alert(
            `delete ${item.name.toLowerCase()}?`,
            'it goes from your pantry and your saved items.',
            [
                { text: 'cancel', style: 'cancel' },
                {
                    text: 'delete',
                    style: 'destructive',
                    onPress: () =>
                        void pantry.remove(item).then(
                            () => router.back(),
                            () =>
                                Alert.alert(
                                    'couldn’t delete',
                                    'check your connection and try again.',
                                ),
                        ),
                },
            ],
        )
    }

    return (
        <Sheet
            title={item ? 'edit item' : 'add item'}
            onSave={save}
            canSave={pantry.ready && name.trim() !== '' && !taken}
        >
            <Label>name</Label>
            <Field
                value={name}
                onChangeText={setName}
                autoFocus={!item}
                accessibilityLabel="name"
                placeholder="fresh sage"
            />
            {taken && (
                <Text style={[styles.note, { color: theme.alert }]}>
                    you already have an item called {same.name}
                </Text>
            )}

            <Label>quantity</Label>
            <Field
                value={quantity}
                onChangeText={setQuantity}
                accessibilityLabel="quantity"
                placeholder="×2"
            />

            {pantry.categories.length > 0 && (
                <>
                    <Label>category</Label>
                    <View style={styles.options}>
                        {[...pantry.categories]
                            .sort((a, b) => a.sortOrder - b.sortOrder)
                            .map((category) => (
                                <Chip
                                    key={category.id}
                                    label={`${category.icon ?? '🍽️'} ${category.name}`}
                                    selected={categoryId === category.id}
                                    onPress={() => setCategoryId(category.id)}
                                />
                            ))}
                    </View>
                </>
            )}

            <View style={[styles.settings, { borderColor: theme.line }]}>
                <SettingRow label="stock">
                    <Segmented options={STOCK} value={stock} onChange={setStock} />
                </SettingRow>
                <SettingRow label="on the shopping list">
                    <Switch
                        accessibilityLabel="on the shopping list"
                        value={onList}
                        onValueChange={setOnList}
                        trackColor={{ true: theme.accentFill, false: theme.out }}
                    />
                </SettingRow>
                <SettingRow label="staple" hint="goes on the list when it runs out">
                    <Switch
                        accessibilityLabel="staple"
                        value={staple}
                        onValueChange={setStaple}
                        trackColor={{ true: theme.accentFill, false: theme.out }}
                    />
                </SettingRow>
                {stock !== 'out' && (
                    <SettingRow label="expires">
                        <DateField value={expires} onChange={setExpires} />
                    </SettingRow>
                )}
            </View>

            {item && (
                <Button
                    label="delete item"
                    look="danger"
                    icon="trash"
                    onPress={remove}
                    style={styles.delete}
                />
            )}
        </Sheet>
    )
}

const styles = StyleSheet.create({
    note: { ...type('small'), marginTop: space.sm },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
    settings: { marginTop: space.xxl, borderBottomWidth: 1 },
    delete: { marginTop: space.xl },
})
