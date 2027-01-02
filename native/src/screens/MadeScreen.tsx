import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { recipeCompletion, toggleUsage, usableUp, type Usage } from '@shared/cooking'
import { DEFAULT_STEP } from '@shared/scale'
import type { Rating } from '@shared/types'
import { Field, Label } from '../components/Form'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { UsageRow } from '../components/UsageRow'
import { useRecipe, useRecipeChanges } from '../lib/recipes'
import { useSave } from '../lib/useSave'
import { pressedStyle, radius, size, space, type, useTheme } from '../theme'

/** "I made this": what it used up, so the pantry and the list stay right. */
export function MadeScreen() {
    const theme = useTheme()
    const params = useLocalSearchParams<{ id: string; scale?: string }>()
    const id = Number(params.id)
    const { recipe, ingredients } = useRecipe(id, Number(params.scale ?? DEFAULT_STEP))
    const { made } = useRecipeChanges()
    const { saving, save } = useSave()
    const [rating, setRating] = useState<Rating>()
    const [note, setNote] = useState('')
    const [usage, setUsage] = useState<Usage>({})

    // One added on this phone moments ago may not have its real id yet.
    const used = usableUp(ingredients).filter(({ item }) => item.id > 0)
    const lineOf = new Map(ingredients.map((m) => [m.ingredient.id, m.line.text]))

    return (
        <Sheet
            title="you made this!"
            saveLabel="log it"
            saving={saving}
            canSave={recipe != null}
            onSave={() => void save(() => made(recipeCompletion(id, { rating, usage, note })))}
        >
            <Text style={[type('body'), { color: theme.ink60 }]}>{recipe?.name}</Text>

            <Label>how was it?</Label>
            <View style={styles.thumbs}>
                {([1, -1] as const).map((value) => {
                    const on = rating === value
                    return (
                        <Pressable
                            key={value}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: on }}
                            accessibilityLabel={value === 1 ? 'loved it' : 'not for me'}
                            onPress={() => setRating(on ? undefined : value)}
                            style={({ pressed }) => [
                                styles.thumb,
                                { backgroundColor: on ? theme.accentFill : theme.chip },
                                pressed && pressedStyle,
                            ]}
                        >
                            <Icon
                                name={value === 1 ? 'up' : 'down'}
                                color={on ? theme.onAccent : theme.ink60}
                            />
                        </Pressable>
                    )
                })}
                <Text style={[type('body'), { color: theme.ink60 }]}>
                    {rating === 1 ? 'loved it' : rating === -1 ? 'not for me' : ''}
                </Text>
            </View>

            <Label>anything to remember?</Label>
            <Field
                value={note}
                onChangeText={setNote}
                placeholder="needed 5 more minutes…"
                accessibilityLabel="anything to remember?"
                autoCapitalize="sentences"
                multiline
                maxLength={900}
                style={styles.note}
            />
            <Text style={[styles.hint, { color: theme.ink60 }]}>
                added to the recipe’s notes, with today’s date.
            </Text>

            {used.length > 0 && (
                <>
                    <Label>running low or used up?</Label>
                    {used.map(({ m, item }) => (
                        <UsageRow
                            key={m.ingredient.id}
                            name={item.name}
                            line={lineOf.get(m.ingredient.id)}
                            hint={m.swap ? `using ${item.name}` : undefined}
                            usage={usage[item.id]}
                            onToggle={(value) => setUsage((u) => toggleUsage(u, item.id, value))}
                        />
                    ))}
                    <Text style={[styles.hint, { color: theme.ink60 }]}>
                        staples you’ve used up go on your shopping list.
                    </Text>
                </>
            )}
        </Sheet>
    )
}

const styles = StyleSheet.create({
    thumbs: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    thumb: {
        width: size.round,
        height: size.round,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.pill,
    },
    note: {
        height: undefined,
        minHeight: 84,
        paddingTop: space.md,
        paddingBottom: space.md,
        textAlignVertical: 'top',
    },
    hint: { ...type('small'), marginTop: space.sm },
})
