import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { sameName } from '@shared/ingredientMatch'
import { ingredientKey, swapGroupsFor, swapsOff } from '@shared/recipeHelper'
import { DEFAULT_STEP } from '@shared/scale'
import { swapNames } from '@shared/swapGroups'
import { Button } from '../components/Buttons'
import { OptionRow } from '../components/Rows'
import { SearchField } from '../components/SearchField'
import { Sheet } from '../components/Sheet'
import { useRecipe, useRecipeChanges } from '../lib/recipes'
import { useSave } from '../lib/useSave'
import { radius, space, type, useTheme } from '../theme'

const MOST_SHOWN = 60

/** Fixes what one ingredient matches in the pantry, for every recipe that uses it. */
export function MatchScreen() {
    const theme = useTheme()
    const params = useLocalSearchParams<{ id: string; ingredient: string; scale?: string }>()
    const scale = Number(params.scale ?? DEFAULT_STEP)
    const { recipe, ingredients, pantry, swapGroups } = useRecipe(Number(params.id), scale)
    const match = ingredients.find((m) => m.ingredient.id === Number(params.ingredient))
    const changes = useRecipeChanges()
    const { saving, save } = useSave()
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
    const groups = swapGroupsFor(match, swapGroups)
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

            {name && !untracked && (
                <View style={[styles.swaps, { backgroundColor: theme.chip }]}>
                    <Text style={[type('body'), { color: theme.ink }]}>
                        {swap
                            ? `using ${swap.name} instead`
                            : noSwaps
                              ? 'swaps are off in this recipe'
                              : groups.length
                                ? `swaps with ${swapNames(groups, name)}`
                                : 'does something else work just as well?'}
                    </Text>
                    <View style={styles.swapButtons}>
                        {(swap || noSwaps) && (
                            <Button
                                label={noSwaps ? 'allow swaps here' : 'not in this recipe'}
                                look="plain"
                                shape="inline"
                                enabled={!saving}
                                onPress={() =>
                                    void save(() => changes.allowSwaps(recipe.id, key, noSwaps))
                                }
                            />
                        )}
                        {groups.map((group) => (
                            <Button
                                key={group.id}
                                label={`edit ${group.name}`}
                                look="plain"
                                shape="inline"
                                onPress={() =>
                                    router.push({ pathname: '/swap', params: { id: group.id } })
                                }
                            />
                        ))}
                        {groups.length === 0 && (
                            <Button
                                label="add a swap"
                                look="plain"
                                shape="inline"
                                onPress={() =>
                                    router.push({ pathname: '/swap', params: { item: key } })
                                }
                            />
                        )}
                    </View>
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
                    <OptionRow
                        key={item.id}
                        label={item.name}
                        selected={selected}
                        enabled={!saving}
                        onPress={() => void save(() => changes.link(key, item.id))}
                    />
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
    swaps: {
        marginTop: space.lg,
        paddingHorizontal: space.lg,
        paddingTop: space.md,
        borderRadius: radius.control,
    },
    swapButtons: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xl },
    choices: { gap: space.sm, marginTop: space.xl },
    hint: { ...type('small'), marginTop: space.xl, marginBottom: space.md },
})
