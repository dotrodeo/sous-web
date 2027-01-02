import { useLocalSearchParams } from 'expo-router'
import { Text } from 'react-native'
import { dayLabel, type PlanEntry } from '@shared/plan'
import { Button } from '../components/Buttons'
import { OptionRow } from '../components/Rows'
import { Sheet } from '../components/Sheet'
import { dayChoices, dayParam, useMeal, usePlan, usePlanChanges } from '../lib/plan'
import { useRecipes } from '../lib/recipes'
import { useSave } from '../lib/useSave'
import { space, type, useTheme } from '../theme'

/** Picks a day for a recipe or meal. With `from`, the plan day it's on now, it moves there
 *  or comes off the plan. */
export function PlanDayScreen() {
    const theme = useTheme()
    const params = useLocalSearchParams<{ kind: PlanEntry['kind']; id: string; from?: string }>()
    const { kind } = params
    const id = Number(params.id)
    const { query, planDays, days } = usePlan()
    const { recipes } = useRecipes()
    const meal = useMeal(id)
    const name = (kind === 'recipe' ? recipes.find((r) => r.id === id) : meal)?.name
    const changes = usePlanChanges()
    const { saving, save } = useSave()

    const dayId = params.from === undefined ? undefined : Number(params.from)
    const entry = dayId === undefined ? undefined : { kind, id, dayId }
    const from = days.find((d) => d.entries.some((e) => e.dayId === dayId))?.key

    return (
        <Sheet title={entry ? 'change the day' : 'add to plan'}>
            <Text style={[type('body'), { color: theme.ink60, marginBottom: space.md }]}>
                {name}
            </Text>
            {query.data &&
                dayChoices(planDays).map((key) => {
                    const there = days.find((d) => d.key === key)?.entries ?? []
                    return (
                        <OptionRow
                            key={dayParam(key)}
                            label={dayLabel(key)}
                            hint={there.map((e) => e.name).join(' · ') || undefined}
                            selected={entry ? key === from : undefined}
                            enabled={!saving}
                            onPress={() =>
                                void save(() =>
                                    entry
                                        ? changes.move(entry, key)
                                        : changes.add({ kind, id }, key),
                                )
                            }
                        />
                    )
                })}
            {entry && (
                <Button
                    label="take off the plan"
                    look="danger"
                    icon="trash"
                    enabled={!saving}
                    onPress={() => void save(() => changes.remove(entry))}
                    style={{ marginTop: space.xl }}
                />
            )}
        </Sheet>
    )
}
