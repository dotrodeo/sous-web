import { router, useLocalSearchParams } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { Alert, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { findByName, stockOf, type Stock } from '@shared/pantryHelper'
import type { PantryItem, PantryItemPatch } from '@shared/types'
import { DateField } from '../components/DateField'
import { Sheet } from '../components/Sheet'
import { changedFields } from '../lib/changedFields'
import { toDay, toExpiry } from '../lib/days'
import { useOnline } from '../lib/device'
import { usePantry } from '../lib/household'
import { fonts, useTheme } from '../theme'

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
        Alert.alert(`delete ${item.name}?`, 'it goes from your pantry and your saved items.', [
            { text: 'cancel', style: 'cancel' },
            {
                text: 'delete',
                style: 'destructive',
                onPress: () =>
                    void pantry.remove(item).then(
                        () => router.back(),
                        () =>
                            Alert.alert('couldn’t delete', 'check your connection and try again.'),
                    ),
            },
        ])
    }

    const field = [
        styles.field,
        { color: theme.ink, backgroundColor: theme.surface, borderColor: theme.line },
    ]
    return (
        <Sheet
            title={item ? 'edit item' : 'add item'}
            onSave={save}
            canSave={pantry.ready && name.trim() !== '' && !taken}
        >
            <Label>name</Label>
            <TextInput
                value={name}
                onChangeText={setName}
                autoFocus={!item}
                autoCapitalize="none"
                accessibilityLabel="name"
                placeholder="fresh sage"
                placeholderTextColor={theme.ink40}
                style={field}
            />
            {taken && (
                <Text style={[styles.note, { color: theme.alert }]}>
                    you already have an item called {same.name}
                </Text>
            )}

            <Label>quantity</Label>
            <TextInput
                value={quantity}
                onChangeText={setQuantity}
                autoCapitalize="none"
                accessibilityLabel="quantity"
                placeholder="×2"
                placeholderTextColor={theme.ink40}
                style={field}
            />

            <Label>stock</Label>
            <View style={styles.options}>
                {(['in', 'low', 'out'] as const).map((option) => (
                    <Chip
                        key={option}
                        label={option}
                        selected={stock === option}
                        onPress={() => setStock(option)}
                        grow
                    />
                ))}
            </View>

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

            <View style={[styles.card, { backgroundColor: theme.surface }]}>
                <Setting label="on the shopping list">
                    <Switch
                        accessibilityLabel="on the shopping list"
                        value={onList}
                        onValueChange={setOnList}
                        trackColor={{ true: theme.accentFill }}
                    />
                </Setting>
                <Setting label="staple" hint="goes on the list when it runs out">
                    <Switch
                        accessibilityLabel="staple"
                        value={staple}
                        onValueChange={setStaple}
                        trackColor={{ true: theme.accentFill }}
                    />
                </Setting>
                {stock !== 'out' && (
                    <Setting label="expires">
                        <DateField value={expires} onChange={setExpires} />
                    </Setting>
                )}
            </View>

            {item && (
                <Pressable accessibilityRole="button" onPress={remove} style={styles.delete}>
                    <Text style={[styles.deleteText, { color: theme.alert }]}>delete item</Text>
                </Pressable>
            )}
        </Sheet>
    )
}

function Label({ children }: { children: string }) {
    const theme = useTheme()
    return <Text style={[styles.label, { color: theme.ink60 }]}>{children}</Text>
}

interface ChipProps {
    label: string
    selected: boolean
    onPress: () => void
    grow?: boolean
}

function Chip({ label, selected, onPress, grow }: ChipProps) {
    const theme = useTheme()
    return (
        <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={onPress}
            style={[
                styles.chip,
                grow && { flex: 1 },
                {
                    backgroundColor: selected ? theme.accentSoft : theme.surface,
                    borderColor: selected ? theme.accent : theme.line,
                },
            ]}
        >
            <Text style={[styles.chipText, { color: selected ? theme.accent : theme.ink }]}>
                {label}
            </Text>
        </Pressable>
    )
}

function Setting(props: { label: string; hint?: string; children: ReactNode }) {
    const theme = useTheme()
    return (
        <View style={styles.setting}>
            <View style={{ flex: 1 }}>
                <Text style={[styles.settingText, { color: theme.ink }]}>{props.label}</Text>
                {props.hint && (
                    <Text style={[styles.hint, { color: theme.ink60 }]}>{props.hint}</Text>
                )}
            </View>
            {props.children}
        </View>
    )
}

const styles = StyleSheet.create({
    label: { fontFamily: fonts.medium, fontSize: 15, marginTop: 18, marginBottom: 8 },
    field: {
        fontFamily: fonts.regular,
        fontSize: 18,
        height: 52,
        borderWidth: 1,
        borderRadius: 16,
        paddingHorizontal: 16,
    },
    note: { fontFamily: fonts.regular, fontSize: 15, marginTop: 8 },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        minHeight: 44,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 14,
        borderWidth: 1,
        borderRadius: 14,
    },
    chipText: { fontFamily: fonts.medium, fontSize: 16 },
    card: { borderRadius: 18, marginTop: 24, paddingHorizontal: 16, paddingVertical: 4 },
    setting: { flexDirection: 'row', alignItems: 'center', minHeight: 58, gap: 12 },
    settingText: { fontFamily: fonts.regular, fontSize: 18 },
    hint: { fontFamily: fonts.regular, fontSize: 14 },
    delete: { minHeight: 48, marginTop: 20, alignItems: 'center', justifyContent: 'center' },
    deleteText: { fontFamily: fonts.medium, fontSize: 17 },
})
