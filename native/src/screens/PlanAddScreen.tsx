import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useRef, useState } from 'react'
import { Alert, StyleSheet, Text, View } from 'react-native'
import { mealAvailability, mealSuggestions, plannedMealIds } from '@shared/meals'
import { dayLabel, type PlanEntry } from '@shared/plan'
import { findRecipes, recipeRows } from '@shared/recipeList'
import { readiness } from '@shared/recipeSort'
import type { Meal, MealIdea } from '@shared/types'
import { Button, IconButton } from '../components/Buttons'
import { Chip, Label, Rail, Segmented } from '../components/Form'
import { MealIdeas } from '../components/MealIdeas'
import { Dot, OptionRow } from '../components/Rows'
import { SearchField } from '../components/SearchField'
import { Sheet } from '../components/Sheet'
import { useHousehold, usePantry } from '../lib/household'
import { dayChoices, dayFromParam, dayParam, usePlan, usePlanChanges } from '../lib/plan'
import { useRecipes } from '../lib/recipes'
import { useSave } from '../lib/useSave'
import { space, type, useTheme } from '../theme'

const KINDS = ['a recipe', 'a meal'] as const
const MOST_SHOWN = 60

/** Picks something to cook for a day. */
export function PlanAddScreen() {
    const params = useLocalSearchParams<{ day: string }>()
    const [day, setDay] = useState(dayFromParam(params.day))
    const [kind, setKind] = useState<(typeof KINDS)[number]>('a recipe')
    const { planDays } = usePlan()
    const changes = usePlanChanges()
    const { saving, save } = useSave()
    const [picked, setPicked] = useState<MealIdea[]>([])
    const savedIdeas = useRef(new Map<string, number>())
    const ideas = kind === 'a meal' ? picked : []
    const add = (planned: Pick<PlanEntry, 'kind' | 'id'>) =>
        void save(() => changes.add(planned, day))

    return (
        <Sheet
            title="add to plan"
            saving={saving}
            saveLabel={`add ${ideas.length}`}
            onSave={
                ideas.length
                    ? () => void save(() => changes.addIdeas(ideas, day, savedIdeas.current))
                    : undefined
            }
        >
            <Rail inSheet>
                {dayChoices(planDays).map((key) => (
                    <Chip
                        key={dayParam(key)}
                        label={dayLabel(key)}
                        selected={key === day}
                        onPress={() => setDay(key)}
                    />
                ))}
            </Rail>
            <View style={styles.kind}>
                <Segmented fill options={KINDS} value={kind} onChange={setKind} />
            </View>
            {kind === 'a recipe' ? (
                <Recipes enabled={!saving} onPick={(id) => add({ kind: 'recipe', id })} />
            ) : (
                <Meals
                    enabled={!saving}
                    picked={picked}
                    onPickIdeas={setPicked}
                    onPick={(id) => add({ kind: 'meal', id })}
                    onNew={() =>
                        router.replace({ pathname: '/meal', params: { day: dayParam(day) } })
                    }
                    onForget={({ id, name }) =>
                        Alert.alert(
                            `forget ${name.toLowerCase()}?`,
                            'it won’t be suggested any more. your pantry stays the same.',
                            [
                                { text: 'cancel', style: 'cancel' },
                                {
                                    text: 'forget',
                                    style: 'destructive',
                                    onPress: () =>
                                        void save(
                                            () => changes.forgetMeal(id),
                                            () => {},
                                        ),
                                },
                            ],
                        )
                    }
                />
            )}
        </Sheet>
    )
}

interface PickProps {
    enabled: boolean
    onPick: (id: number) => void
}

/** Closest to ready first, as on the recipes tab. */
function Recipes({ enabled, onPick }: PickProps) {
    const theme = useTheme()
    const { recipes, links, swapGroups } = useRecipes()
    const { items } = usePantry()
    const [query, setQuery] = useState('')
    const rows = useMemo(
        () => recipeRows(recipes, items, links, swapGroups),
        [recipes, items, links, swapGroups],
    )
    const found = useMemo(
        () => findRecipes(rows, { query, tags: [], sort: 'ready', links }).slice(0, MOST_SHOWN),
        [rows, query, links],
    )
    return (
        <>
            <SearchField
                icon="search"
                placeholder="search recipes or ingredients"
                value={query}
                onChangeText={setQuery}
                autoCorrect={false}
            />
            {found.map((row) => (
                <OptionRow
                    key={row.recipe.id}
                    label={row.name}
                    hint={row.via || undefined}
                    accessibilityLabel={`add ${row.name}`}
                    enabled={enabled}
                    onPress={() => onPick(row.recipe.id)}
                    before={<Dot readiness={readiness(row)} />}
                />
            ))}
            {found.length === 0 && (
                <Text style={[styles.hint, { color: theme.ink60 }]}>
                    {recipes.length ? 'no recipes match' : 'no recipes yet'}
                </Text>
            )}
        </>
    )
}

interface MealsProps extends PickProps {
    onNew: () => void
    onForget: (meal: Meal) => void
    picked: MealIdea[]
    onPickIdeas: (ideas: MealIdea[]) => void
}

/** Meals made before that aren't on the plan, or a new one. */
function Meals({ enabled, onPick, onNew, onForget, picked, onPickIdeas }: MealsProps) {
    const theme = useTheme()
    // An admin turns AI on for an account, in soupi.
    const ai = useHousehold().user.data?.aiEnabled === true
    const { planDays, meals } = usePlan()
    const { items } = usePantry()
    const suggested = mealSuggestions(meals, plannedMealIds(planDays), MOST_SHOWN)
    return (
        <>
            <Button label="new meal" look="soft" icon="add" enabled={enabled} onPress={onNew} />
            <Text style={[styles.hint, { color: theme.ink60 }]}>
                a meal is a name and what you need from the pantry, no recipe.
            </Text>
            {ai && <MealIdeas picked={picked} onPick={onPickIdeas} enabled={enabled} />}
            {ai && suggested.length > 0 && <Label>meals you’ve made</Label>}
            {suggested.map((meal) => (
                <OptionRow
                    key={meal.id}
                    label={meal.name}
                    hint={`${meal.items.length} item${meal.items.length === 1 ? '' : 's'}`}
                    accessibilityLabel={`add ${meal.name}`}
                    enabled={enabled}
                    onPress={() => onPick(meal.id)}
                    before={<Dot readiness={readiness(mealAvailability(meal, items))} />}
                >
                    <IconButton
                        icon="close"
                        size={16}
                        label={`don’t suggest ${meal.name} again`}
                        color={theme.ink40}
                        onPress={() => onForget(meal)}
                    />
                </OptionRow>
            ))}
        </>
    )
}

const styles = StyleSheet.create({
    kind: { marginVertical: space.lg },
    hint: { ...type('small'), marginTop: space.md, marginBottom: space.sm },
})
