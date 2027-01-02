import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, StyleSheet, Text, View } from 'react-native'
import {
    MAX_SWAP_ITEM,
    MAX_SWAP_NAME,
    swapGroupPatch,
    swapSuggestions,
    withSwapItem,
} from '@shared/swapGroups'
import { Button, IconButton } from '../components/Buttons'
import { Field, Label } from '../components/Form'
import { Icon } from '../components/Icon'
import { OptionRow } from '../components/Rows'
import { SearchField } from '../components/SearchField'
import { Sheet } from '../components/Sheet'
import { usePantry } from '../lib/household'
import { useRecipes } from '../lib/recipes'
import { useSettingsChanges } from '../lib/settings'
import { useSave } from '../lib/useSave'
import { size, space, type, useTheme } from '../theme'

/** Edits the swap group in the `id` parameter, or makes one, starting with `item` if it's
 *  given. */
export function SwapScreen() {
    const theme = useTheme()
    const params = useLocalSearchParams<{ id?: string; item?: string }>()
    const { swapGroups } = useRecipes()
    const pantry = usePantry()
    // What it opened with, so a live update doesn't undo what's typed.
    const [group] = useState(() => swapGroups.find((g) => g.id === Number(params.id)))
    const changes = useSettingsChanges()
    const { saving, save } = useSave()
    const [items, setItems] = useState(group?.items ?? (params.item ? [params.item] : []))
    const [typed, setTyped] = useState('')
    const [name, setName] = useState(group?.name ?? '')

    const add = (item: string) => {
        setItems((now) => withSwapItem(now, item))
        setTyped('')
    }
    /** Anything still in the field counts too. */
    const all = withSwapItem(items, typed)

    const remove = (id: number) =>
        Alert.alert('delete these swaps?', 'recipes will only count the ingredient they name.', [
            { text: 'cancel', style: 'cancel' },
            {
                text: 'delete',
                style: 'destructive',
                onPress: () => void save(() => changes.removeSwaps(id)),
            },
        ])

    return (
        <Sheet
            title={group ? 'edit swaps' : 'new swaps'}
            canSave={all.length >= 2}
            saving={saving}
            onSave={() => void save(() => changes.saveSwaps(swapGroupPatch(group?.id, name, all)))}
        >
            <Text style={[type('small'), { color: theme.ink60 }]}>
                when a recipe calls for one of these and it’s not in stock, another one counts. the
                first in stock is used.
            </Text>
            <Label>ingredients</Label>
            {items.map((item) => (
                <View key={item} style={[styles.item, { borderColor: theme.line }]}>
                    <Text style={[type('body'), { flex: 1, color: theme.ink }]}>{item}</Text>
                    <IconButton
                        icon="close"
                        size={16}
                        label={`remove ${item}`}
                        color={theme.ink40}
                        onPress={() => setItems((now) => now.filter((i) => i !== item))}
                    />
                </View>
            ))}
            {items.length > 0 && <View style={{ height: space.md }} />}
            <SearchField
                icon="add"
                placeholder={items.length ? 'add another' : 'peanut oil'}
                value={typed}
                onChangeText={setTyped}
                maxLength={MAX_SWAP_ITEM}
                autoFocus={!group}
                autoCorrect={false}
                returnKeyType="done"
                submitBehavior="submit"
                onSubmitEditing={() => add(typed)}
            />
            {swapSuggestions(items, typed, pantry.items).map((item) => (
                <OptionRow
                    key={item.id}
                    label={item.name}
                    onPress={() => add(item.name)}
                    before={<Icon name="add" size={18} color={theme.accent} />}
                />
            ))}

            <Label>name (optional)</Label>
            <Field
                value={name}
                onChangeText={setName}
                maxLength={MAX_SWAP_NAME}
                accessibilityLabel="name"
                placeholder="neutral oils"
            />

            {group && (
                <Button
                    label="delete these swaps"
                    look="danger"
                    icon="trash"
                    enabled={!saving}
                    onPress={() => remove(group.id)}
                    style={{ marginTop: space.section }}
                />
            )}
        </Sheet>
    )
}

const styles = StyleSheet.create({
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: size.row,
        borderBottomWidth: 1,
    },
})
