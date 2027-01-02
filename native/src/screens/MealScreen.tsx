import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { itemStatus, mealCompletion, toggleOnList, toggleUsage, type Usage } from '@shared/cooking'
import { mealAvailability, mealItemPantry } from '@shared/meals'
import { findByName } from '@shared/pantryHelper'
import type { Meal } from '@shared/types'
import { Button, IconButton } from '../components/Buttons'
import { Chip, Field, Label } from '../components/Form'
import { Icon } from '../components/Icon'
import { OptionRow } from '../components/Rows'
import { SearchField } from '../components/SearchField'
import { Sheet } from '../components/Sheet'
import { ShopButton } from '../components/ShopButton'
import { UsageRow } from '../components/UsageRow'
import { usePantry } from '../lib/household'
import { dayFromParam, useMeal, usePlanChanges } from '../lib/plan'
import { useSave } from '../lib/useSave'
import { size, space, type, useTheme } from '../theme'

const MOST_SHOWN = 6

/** The meal in the `id` parameter: a name and what it needs, no recipe. Without an id it's a
 *  new one, for the `day` parameter. */
export function MealScreen() {
    const params = useLocalSearchParams<{ id?: string; day?: string }>()
    const meal = useMeal(Number(params.id))
    const [mode, setMode] = useState<'view' | 'edit' | 'made'>('view')
    if (params.id === undefined) return <MealForm day={params.day} onSaved={() => router.back()} />
    if (!meal) return <Sheet title="meal">{null}</Sheet>
    if (mode === 'edit') return <MealForm meal={meal} onSaved={() => setMode('view')} />
    if (mode === 'made') return <MealMade meal={meal} />
    return <MealView meal={meal} onEdit={() => setMode('edit')} onMade={() => setMode('made')} />
}

interface MealViewProps {
    meal: Meal
    onEdit: () => void
    onMade: () => void
}

function MealView({ meal, onEdit, onMade }: MealViewProps) {
    const theme = useTheme()
    const pantry = usePantry()
    const { have, need } = mealAvailability(meal, pantry.items)
    return (
        <Sheet title={meal.name}>
            <Text style={[type('body'), { color: theme.ink60, marginBottom: space.md }]}>
                {need === 0
                    ? 'edit the meal to add what it needs'
                    : `${have} of ${need} item${need === 1 ? '' : 's'} in your pantry`}
            </Text>
            {meal.items.map((mealItem) => {
                const item = mealItemPantry(mealItem, pantry.items)
                return (
                    <View key={mealItem.id} style={[styles.item, { borderColor: theme.line }]}>
                        <View style={{ flex: 1 }}>
                            <Text style={[type('body'), { color: theme.ink }]}>{item.name}</Text>
                            {mealItem.optional && (
                                <Text style={[type('small'), { color: theme.ink60 }]}>
                                    optional
                                </Text>
                            )}
                        </View>
                        <ShopButton
                            status={itemStatus(item)}
                            name={item.name}
                            onPress={() => pantry.update(item, toggleOnList(item))}
                        />
                    </View>
                )
            })}
            <View style={styles.buttons}>
                <Button label="I made this" icon="check" onPress={onMade} style={{ flex: 1 }} />
                <Button label="edit" look="soft" onPress={onEdit} style={{ flex: 1 }} />
            </View>
        </Sheet>
    )
}

/** What it used up. Then it comes off the plan. */
function MealMade({ meal }: { meal: Meal }) {
    const theme = useTheme()
    const { items } = usePantry()
    const { madeMeal } = usePlanChanges()
    const { saving, save } = useSave()
    const [usage, setUsage] = useState<Usage>({})
    const used = meal.items.map((i) => mealItemPantry(i, items)).filter((item) => item.isInStock)
    return (
        <Sheet
            title="you made this!"
            saveLabel="log it"
            saving={saving}
            onSave={() => void save(() => madeMeal(meal.id, mealCompletion(usage)))}
        >
            <Text style={[type('body'), { color: theme.ink }]}>{meal.name}</Text>
            <Text style={[type('small'), { color: theme.ink60 }]}>
                it comes off your plan, and you can plan it again any time.
            </Text>
            {used.length > 0 && <Label>running low or used up?</Label>}
            {used.map((item) => (
                <UsageRow
                    key={item.id}
                    name={item.name}
                    usage={usage[item.id]}
                    onToggle={(value) => setUsage((u) => toggleUsage(u, item.id, value))}
                />
            ))}
        </Sheet>
    )
}

interface MealFormProps {
    meal?: Meal
    /** The day to plan a new one for. */
    day?: string
    onSaved: () => void
}

function MealForm({ meal, day, onSaved }: MealFormProps) {
    const theme = useTheme()
    const { items: pantryItems } = usePantry()
    const changes = usePlanChanges()
    const { saving, save } = useSave()
    const [name, setName] = useState(meal?.name ?? '')
    const [needs, setNeeds] = useState(
        () => meal?.items.map(({ pantryItemId, optional }) => ({ pantryItemId, optional })) ?? [],
    )
    const [search, setSearch] = useState('')
    /** Set once it's saved, so that trying again after an error doesn't make a second one. */
    const savedId = useRef(meal?.id)

    const typed = search.trim()
    const words = typed.toLowerCase().split(/\s+/)
    const needed = new Set(needs.map((n) => n.pantryItemId))
    const options = typed
        ? pantryItems
              // One added on this phone moments ago may not have its real id yet.
              .filter((it) => it.id > 0 && !needed.has(it.id))
              .filter((it) => words.every((w) => it.name.toLowerCase().includes(w)))
              .slice(0, MOST_SHOWN)
        : []
    const need = (pantryItemId: number) => {
        setNeeds((now) => [...now, { pantryItemId, optional: false }])
        setSearch('')
    }
    const submit = () =>
        save(async () => {
            const patch = { id: savedId.current, name: name.trim(), items: needs }
            savedId.current = (await changes.saveMeal(patch)).id
            if (day === undefined) return
            await changes.add({ kind: 'meal', id: savedId.current }, dayFromParam(day))
        }, onSaved)

    return (
        <Sheet
            title={meal ? 'edit meal' : 'new meal'}
            saving={saving}
            canSave={name.trim() !== ''}
            onSave={() => void submit()}
        >
            <Label>name</Label>
            <Field
                value={name}
                onChangeText={setName}
                autoFocus={!meal}
                accessibilityLabel="name"
                placeholder="tacos"
            />
            <Label>what you need</Label>
            {needs.map(({ pantryItemId: id, optional }) => {
                const label = pantryItems.find((it) => it.id === id)?.name ?? 'item'
                return (
                    <View key={id} style={[styles.item, { borderColor: theme.line }]}>
                        <Text style={[type('body'), { flex: 1, color: theme.ink }]}>{label}</Text>
                        <Chip
                            multiple
                            label="optional"
                            selected={optional}
                            onPress={() =>
                                setNeeds((now) =>
                                    now.map((n) =>
                                        n.pantryItemId === id ? { ...n, optional: !optional } : n,
                                    ),
                                )
                            }
                        />
                        <IconButton
                            icon="close"
                            size={16}
                            label={`remove ${label}`}
                            color={theme.ink60}
                            onPress={() =>
                                setNeeds((now) => now.filter((n) => n.pantryItemId !== id))
                            }
                        />
                    </View>
                )
            })}
            <View style={{ height: space.md }} />
            <SearchField
                icon="search"
                placeholder="add from your pantry"
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
                returnKeyType="done"
                submitBehavior="submit"
                onSubmitEditing={() => options[0] && need(options[0].id)}
            />
            {options.map((item) => (
                <OptionRow
                    key={item.id}
                    label={item.name}
                    onPress={() => need(item.id)}
                    before={<Icon name="add" size={18} color={theme.accent} />}
                />
            ))}
            {typed !== '' && !findByName(pantryItems, typed) && (
                <OptionRow
                    label={`“${typed}”`}
                    hint="new, not in your pantry yet"
                    enabled={!saving}
                    onPress={() =>
                        void save(
                            async () => need(await changes.addItem(typed)),
                            () => {},
                        )
                    }
                    before={<Icon name="add" size={18} color={theme.accent} />}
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
        borderTopWidth: 1,
    },
    buttons: { flexDirection: 'row', gap: space.md, marginTop: space.xl },
})
