import { useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { sameName } from '@shared/ingredientMatch'
import { ingredientKey, swapsOff } from '@shared/recipeHelper'
import { DEFAULT_STEP } from '@shared/scale'
import { Button } from '../components/Buttons'
import { Icon } from '../components/Icon'
import { SearchField } from '../components/SearchField'
import { Sheet } from '../components/Sheet'
import { useRecipe, useRecipeChanges, useSaveAndClose } from '../lib/recipes'
import { pressedStyle, size, space, type, useTheme } from '../theme'

const MOST_SHOWN = 60

/** Fixes what one ingredient matches in the pantry, for every recipe that uses it. */
export function MatchScreen() {
    const theme = useTheme()
    const params = useLocalSearchParams<{ id: string; ingredient: string; scale?: string }>()
    const scale = Number(params.scale ?? DEFAULT_STEP)
    const { recipe, ingredients, pantry } = useRecipe(Number(params.id), scale)
    const match = ingredients.find((m) => m.ingredient.id === Number(params.ingredient))
    const changes = useRecipeChanges()
    const { saving, save } = useSaveAndClose()
    const [search, setSearch] = useState('')

    const options = useMemo(() => {
        const wanted = search.trim().toLowerCase()
        return pantry.items
            .filter((it) => it.id > 0 && it.name.toLowerCase().includes(wanted))
            .sort((a, b) => a.name.localeCompare(b.name))
            .slice(0, MOST_SHOWN)
    }, [pantry.items, search])

    if (!recipe || !match) return <Sheet title="match ingredient">{null}</Sheet>

    const key = ingredientKey(match.ingredient)
    const name = match.ingredient.item?.trim()
    const { link, swap, untracked, pantryItem } = match
    const notKept = link?.noMatch ?? false
    const noSwaps = swapsOff(recipe, match.ingredient)
    const current = untracked
        ? 'always have (not tracked)'
        : pantryItem
          ? `${pantryItem.name}${link && !notKept ? ' (your match)' : ' (automatic)'}`
          : notKept
            ? 'not in your pantry (your choice)'
            : 'nothing in your pantry'

    const choice = (label: string, change: () => Promise<unknown>, enabled = true) => (
        <Button
            label={label}
            look="soft"
            enabled={enabled && !saving}
            onPress={() => void save(change)}
        />
    )

    return (
        <Sheet title="match ingredient">
            <Text style={[type('body', 'medium'), { color: theme.ink }]}>{match.line.text}</Text>
            <Text style={[type('small'), { color: theme.ink60 }]}>matched to: {current}</Text>

            {name && !untracked && (swap || noSwaps) && (
                <View style={styles.swap}>
                    <Text style={[type('body'), { color: theme.ink, flex: 1 }]}>
                        {swap ? `using ${swap.name} instead` : 'swaps are off in this recipe'}
                    </Text>
                    <Button
                        label={noSwaps ? 'allow swaps here' : 'not in this recipe'}
                        look="plain"
                        shape="inline"
                        enabled={!saving}
                        onPress={() => void save(() => changes.allowSwaps(recipe.id, key, noSwaps))}
                    />
                </View>
            )}

            <View style={styles.choices}>
                {name &&
                    !pantry.items.some((it) => sameName(name, it.name)) &&
                    choice(`add “${name}” to my pantry`, () => changes.addToPantry(name, key))}
                {choice('always have, don’t track', () => changes.link(key, null), !untracked)}
                {name &&
                    choice(
                        'not in my pantry',
                        () => changes.link(key, null, true),
                        !(notKept && !pantryItem),
                    )}
                {link && choice('use automatic matching', () => changes.unlink(link.id))}
            </View>

            <Text style={[styles.hint, { color: theme.ink60 }]}>
                or pick a pantry item. it applies to every recipe with “{key}”.
            </Text>
            <SearchField
                icon="search"
                placeholder="search your pantry"
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
            />
            {options.map((item) => {
                const selected = !untracked && !notKept && pantryItem?.id === item.id
                return (
                    <Pressable
                        key={item.id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected, disabled: saving }}
                        disabled={saving}
                        onPress={() => void save(() => changes.link(key, item.id))}
                        style={({ pressed }) => [
                            styles.option,
                            { borderColor: theme.line },
                            pressed && pressedStyle,
                        ]}
                    >
                        <Text
                            style={[
                                type('body', 'medium'),
                                { flex: 1, color: selected ? theme.accent : theme.ink },
                            ]}
                        >
                            {item.name}
                        </Text>
                        {selected && <Icon name="check" size={18} color={theme.accent} />}
                    </Pressable>
                )
            })}
            {options.length === 0 && (
                <Text style={[styles.hint, { color: theme.ink60 }]}>
                    no pantry items match “{search.trim()}”
                </Text>
            )}
        </Sheet>
    )
}

const styles = StyleSheet.create({
    swap: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md },
    choices: { gap: space.sm, marginTop: space.xl },
    hint: { ...type('small'), marginTop: space.xl, marginBottom: space.md },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: size.row,
        borderBottomWidth: 1,
    },
})
