import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { MAX_STEER, ideasError } from '@shared/mealIdeas'
import { findByName } from '@shared/pantryHelper'
import { mealIdeaService } from '@shared/services'
import type { MealIdea } from '@shared/types'
import { api } from '../lib/client'
import { useHousehold, usePantry } from '../lib/household'
import { pressedStyle, radius, space, type, useTheme } from '../theme'
import { Button } from './Buttons'
import { Field, Label } from './Form'
import { Badge, Mark } from './Rows'

interface MealIdeasProps {
    picked: MealIdea[]
    onPick: (picked: MealIdea[]) => void
    enabled: boolean
}

/** AI ideas for dishes from what's in stock, with an optional short steer. Any number can be
 *  picked; the screen adds them to the plan. */
export function MealIdeas({ picked, onPick, enabled }: MealIdeasProps) {
    const theme = useTheme()
    const householdId = useHousehold().household?.id
    const pantry = usePantry()
    const [steer, setSteer] = useState('')
    const [ideas, setIdeas] = useState<MealIdea[]>()
    const [asking, setAsking] = useState(false)
    const [problem, setProblem] = useState('')
    /** Ideas whose extras were put on the list. */
    const [listed, setListed] = useState<string[]>([])

    const ask = async (more = false) => {
        if (asking) return
        setAsking(true)
        setProblem('')
        try {
            const { ideas: found } = await mealIdeaService.suggest(api, householdId!, {
                steer: steer.trim() || undefined,
                // Leaves out what's shown, or the server would send the same ones again.
                exclude: ideas?.length ? ideas.map((i) => i.name) : undefined,
            })
            setIdeas(more ? [...(ideas ?? []), ...found] : found)
            if (!more) onPick([])
        } catch (error) {
            setProblem(ideasError(error))
        } finally {
            setAsking(false)
        }
    }
    const toggle = (idea: MealIdea) =>
        onPick(picked.includes(idea) ? picked.filter((i) => i !== idea) : [...picked, idea])
    const listExtras = (idea: MealIdea) => {
        for (const name of idea.missingOptional) {
            const item = findByName(pantry.items, name)
            if (item) pantry.update(item, { isInShoppingList: true })
            else pantry.add(name, { isInShoppingList: true, isInStock: false })
        }
        setListed((now) => [...now, idea.name])
    }
    const notForUs = (idea: MealIdea) => {
        setIdeas((now) => now?.filter((i) => i !== idea))
        onPick(picked.filter((i) => i !== idea))
        // At worst it's suggested again some day.
        void mealIdeaService.dismiss(api, householdId!, idea.name).catch(() => {})
    }

    return (
        <>
            <Label>ideas from your pantry</Label>
            <View style={styles.ask}>
                <Field
                    value={steer}
                    onChangeText={setSteer}
                    maxLength={MAX_STEER}
                    accessibilityLabel="what kind of ideas"
                    placeholder="quick, vegetarian…"
                    returnKeyType="go"
                    onSubmitEditing={() => void ask()}
                    style={{ flex: 1, minWidth: 0 }}
                />
                <Button
                    label={ideas ? 'new ideas' : 'get ideas'}
                    look="soft"
                    enabled={enabled && !asking}
                    onPress={() => void ask()}
                />
            </View>
            {problem !== '' && (
                <Text
                    accessibilityLiveRegion="polite"
                    style={[styles.note, { color: theme.alert }]}
                >
                    {problem}
                </Text>
            )}
            {ideas?.length === 0 && !asking && (
                <Text style={[styles.note, { color: theme.ink60 }]}>
                    no ideas from what’s in stock. ask for something else, or restock a few things.
                </Text>
            )}
            {ideas?.map((idea) => {
                const on = picked.includes(idea)
                return (
                    <View
                        key={idea.name}
                        style={[
                            styles.idea,
                            {
                                borderColor: on ? theme.accent : theme.line,
                                backgroundColor: on ? theme.accentSoft : theme.surface,
                            },
                        ]}
                    >
                        <Pressable
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: on }}
                            onPress={() => toggle(idea)}
                            style={({ pressed }) => [styles.pick, pressed && pressedStyle]}
                        >
                            <Mark fill={on ? theme.accentFill : undefined} />
                            <View style={{ flex: 1 }}>
                                <View style={styles.title}>
                                    <Text style={[styles.name, { color: theme.ink }]}>
                                        {idea.name}
                                    </Text>
                                    {idea.course === 'side' && <Badge>side</Badge>}
                                </View>
                                <Text style={[type('small'), { color: theme.ink60 }]}>
                                    {idea.cuisine} · {idea.minutes} min
                                </Text>
                                <Text style={[styles.about, { color: theme.ink }]}>
                                    {idea.description}
                                </Text>
                                <Text style={[type('small'), { color: theme.ink60 }]}>
                                    uses {idea.uses.map((u) => u.name).join(', ')}
                                </Text>
                                {idea.missingOptional.length > 0 && (
                                    <Text style={[type('small'), { color: theme.ink60 }]}>
                                        nice to have: {idea.missingOptional.join(', ')}
                                    </Text>
                                )}
                            </View>
                        </Pressable>
                        <View style={styles.actions}>
                            {idea.missingOptional.length > 0 &&
                                (listed.includes(idea.name) ? (
                                    <Button
                                        label="on the list"
                                        look="plain"
                                        shape="inline"
                                        icon="check"
                                        enabled={false}
                                        onPress={() => {}}
                                    />
                                ) : (
                                    <Button
                                        label="extras to list"
                                        look="plain"
                                        shape="inline"
                                        icon="cart"
                                        onPress={() => listExtras(idea)}
                                    />
                                ))}
                            <Button
                                label="not for us"
                                look="plain"
                                shape="inline"
                                icon="down"
                                onPress={() => notForUs(idea)}
                            />
                        </View>
                    </View>
                )
            })}
            {asking && (
                <View accessible accessibilityLiveRegion="polite" style={styles.asking}>
                    <ActivityIndicator color={theme.accent} />
                    <Text style={[type('small'), { color: theme.ink60 }]}>
                        looking through your pantry. this takes a few seconds…
                    </Text>
                </View>
            )}
            {!!ideas?.length && !asking && (
                <Button
                    label="more ideas"
                    look="plain"
                    icon="add"
                    enabled={enabled}
                    onPress={() => void ask(true)}
                />
            )}
        </>
    )
}

const styles = StyleSheet.create({
    ask: { flexDirection: 'row', gap: space.sm },
    note: { ...type('small'), marginTop: space.md },
    idea: {
        marginTop: space.md,
        paddingHorizontal: space.lg,
        borderWidth: 1.5,
        borderRadius: radius.card,
    },
    pick: { flexDirection: 'row', gap: space.md, paddingTop: space.lg },
    title: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    name: { ...type('body', 'semibold'), flexShrink: 1 },
    about: { ...type('body'), marginVertical: space.xs },
    actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.xl },
    asking: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.lg },
})
