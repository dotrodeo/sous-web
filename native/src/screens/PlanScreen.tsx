import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { dayLabel, planSummary, type DayKey, type PlanEntry } from '@shared/plan'
import { Button, IconButton, RoundButton } from '../components/Buttons'
import { Badge, CardRow, Dot, SectionTitle } from '../components/Rows'
import { EmptyNote, TabScreen } from '../components/Screen'
import { usePantry } from '../lib/household'
import { dayParam, useFreshPlan, usePlan } from '../lib/plan'
import { pressedStyle, size, space, type, useTheme } from '../theme'

interface Section {
    key: string
    day: DayKey
    data: PlanEntry[]
}

/** What to cook, from today on. Days that went by are left out, so there's nothing to catch
 *  up on, and a day shows only when something is planned for it. */
export function PlanScreen() {
    const theme = useTheme()
    const { query, days, shopping } = usePlan()
    const { ready } = usePantry()
    useFreshPlan()
    const sections = days
        .filter((d) => d.entries.length > 0)
        .map((d): Section => ({ key: dayParam(d.key), day: d.key, data: d.entries }))
    const missing = shopping.rows.filter((r) => r.status === 'missing').length

    const add = (day: DayKey) =>
        router.push({ pathname: '/plan-add', params: { day: dayParam(day) } })

    return (
        <TabScreen<PlanEntry, Section>
            title="plan"
            summary={query.data ? planSummary(days) : ' '}
            actions={
                query.data && (
                    <RoundButton icon="add" label="add to plan" onPress={() => add(null)} />
                )
            }
            sections={sections}
            keyExtractor={({ dayId, kind, id }) => `${dayId}-${kind}-${id}`}
            renderSectionHeader={({ section: { day, data } }) => (
                <SectionTitle title={dayLabel(day)} count={data.length}>
                    <IconButton
                        icon="add"
                        label={`add to ${dayLabel(day)}`}
                        color={theme.accent}
                        onPress={() => add(day)}
                    />
                </SectionTitle>
            )}
            renderItem={({ item, index, section }) => (
                <CardRow first={index === 0} last={index === section.data.length - 1}>
                    <Row entry={item} />
                </CardRow>
            )}
            ListEmptyComponent={
                <EmptyNote query={query}>
                    nothing planned yet. tap + to add a recipe or a meal.
                </EmptyNote>
            }
        >
            {sections.length > 0 && ready && (
                <Button
                    label={`shop for the plan${missing ? ` · ${missing}` : ''}`}
                    look="soft"
                    icon="cart"
                    onPress={() => router.push('/plan-shop')}
                />
            )}
        </TabScreen>
    )
}

const READINESS = ['everything in stock', 'some in stock', 'nothing in stock']

function Row({ entry }: { entry: PlanEntry }) {
    const theme = useTheme()
    const { kind, id, dayId, name, readiness } = entry
    return (
        <>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${name}, ${READINESS[readiness]}`}
                onPress={() =>
                    kind === 'recipe'
                        ? router.push({ pathname: '/recipe/[id]', params: { id } })
                        : router.push({ pathname: '/meal', params: { id } })
                }
                style={({ pressed }) => [styles.row, pressed && pressedStyle]}
            >
                <Dot readiness={readiness} />
                <View style={{ flex: 1 }}>
                    <Text style={[type('body', 'medium'), { color: theme.ink }]}>{name}</Text>
                </View>
                {kind === 'meal' && <Badge>meal</Badge>}
            </Pressable>
            <IconButton
                icon="edit"
                label={`move or remove ${name}`}
                color={theme.ink60}
                onPress={() =>
                    router.push({ pathname: '/plan-day', params: { kind, id, from: dayId } })
                }
            />
        </>
    )
}

const styles = StyleSheet.create({
    row: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: size.row,
        paddingVertical: space.md,
    },
})
