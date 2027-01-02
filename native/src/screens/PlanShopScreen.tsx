import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { toggleOnList } from '@shared/cooking'
import type { PlanShoppingStatus } from '@shared/planShopping'
import { Label } from '../components/Form'
import { Mark } from '../components/Rows'
import { Sheet } from '../components/Sheet'
import { usePantry } from '../lib/household'
import { usePlan } from '../lib/plan'
import { pressedStyle, size, space, type, useTheme } from '../theme'

const SECTIONS: [PlanShoppingStatus, string][] = [
    ['missing', 'missing'],
    ['low', 'running low'],
    ['listed', 'already on the list'],
]

/** What the plan needs that isn't in the kitchen, to put on the list in one go. */
export function PlanShopScreen() {
    const theme = useTheme()
    const pantry = usePantry()
    const { shopping } = usePlan()
    // Fixed when the sheet opens, so a live update doesn't move rows about.
    const [{ rows, recipeCount }] = useState(shopping)
    const [checked, setChecked] = useState(
        () => new Set(rows.filter((r) => r.status === 'missing').map((r) => r.key)),
    )
    const toggle = (key: string) =>
        setChecked((now) => {
            const next = new Set(now)
            if (!next.delete(key)) next.add(key)
            return next
        })

    const save = () => {
        for (const { key, name, itemId } of rows) {
            if (!checked.has(key)) continue
            const item = pantry.items.find((it) => it.id === itemId)
            if (!item) pantry.add(name, { isInShoppingList: true, isInStock: false })
            // Someone may have put it on the list since.
            else if (!item.isInShoppingList) pantry.update(item, toggleOnList(item))
        }
        router.back()
    }

    return (
        <Sheet
            title="shop for the plan"
            saveLabel={checked.size ? `add ${checked.size}` : 'add'}
            canSave={pantry.ready && checked.size > 0}
            onSave={save}
        >
            <Text style={[type('body'), { color: theme.ink60 }]}>
                for the {recipeCount} meal{recipeCount === 1 ? '' : 's'} on your plan
            </Text>
            {rows.every((r) => r.status === 'listed') && (
                <Text style={[styles.none, { color: theme.ink }]}>
                    everything the plan needs is in stock
                    {rows.length ? ' or already on the list' : ''}.
                </Text>
            )}
            {SECTIONS.map(([status, title]) => {
                const shown = rows.filter((r) => r.status === status)
                if (!shown.length) return null
                const listed = status === 'listed'
                return (
                    <View key={status}>
                        <Label>{title}</Label>
                        {shown.map(({ key, name, recipes }) => {
                            const on = listed || checked.has(key)
                            return (
                                <Pressable
                                    key={key}
                                    accessibilityRole="checkbox"
                                    accessibilityLabel={name}
                                    accessibilityState={{ checked: on, disabled: listed }}
                                    disabled={listed}
                                    onPress={() => toggle(key)}
                                    style={({ pressed }) => [
                                        styles.row,
                                        { borderColor: theme.line },
                                        pressed && pressedStyle,
                                    ]}
                                >
                                    <Mark
                                        fill={
                                            listed ? theme.out : on ? theme.accentFill : undefined
                                        }
                                    />
                                    <View style={{ flex: 1 }}>
                                        <Text
                                            style={[
                                                type('body', 'medium'),
                                                { color: listed ? theme.ink60 : theme.ink },
                                            ]}
                                        >
                                            {name}
                                        </Text>
                                        <Text style={[type('small'), { color: theme.ink60 }]}>
                                            {recipes.join(' · ')}
                                        </Text>
                                    </View>
                                </Pressable>
                            )
                        })}
                    </View>
                )
            })}
        </Sheet>
    )
}

const styles = StyleSheet.create({
    none: { ...type('body', 'medium'), marginTop: space.xl },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: size.row,
        paddingVertical: space.sm,
        borderTopWidth: 1,
    },
})
