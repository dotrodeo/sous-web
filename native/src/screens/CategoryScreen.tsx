import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import { CATEGORY_ICONS, DEFAULT_CATEGORY_ICON } from '@shared/categories'
import { Button } from '../components/Buttons'
import { Field, Label, SettingRow } from '../components/Form'
import { Sheet } from '../components/Sheet'
import { usePantry } from '../lib/household'
import { useSettingsChanges } from '../lib/settings'
import { useSave } from '../lib/useSave'
import { radius, size, space, type, useTheme } from '../theme'

/** Edits the category in the `id` parameter, or adds one without it. */
export function CategoryScreen() {
    const theme = useTheme()
    const params = useLocalSearchParams<{ id?: string }>()
    const { categories } = usePantry()
    // What it opened with, so a live update doesn't undo what's typed.
    const [category] = useState(() => categories.find((c) => c.id === Number(params.id)))
    const changes = useSettingsChanges()
    const { saving, save } = useSave()
    const [name, setName] = useState(category?.name ?? '')
    const [icon, setIcon] = useState(category?.icon ?? DEFAULT_CATEGORY_ICON)
    const [isNonFood, setIsNonFood] = useState(category?.isNonFood ?? false)
    // Its own icon first, when it's not one of the usual ones.
    const [icons] = useState(() => [...new Set([icon, ...CATEGORY_ICONS])])

    const wanted = name.trim().toLowerCase()
    // soupi would change the one that's there.
    const same = categories.find((c) => c.name.trim().toLowerCase() === wanted)
    const taken = same && same.id !== category?.id

    const remove = (id: number) =>
        Alert.alert(
            `delete ${category?.name.toLowerCase()}?`,
            'what’s in it stays in your pantry, without a category.',
            [
                { text: 'cancel', style: 'cancel' },
                {
                    text: 'delete',
                    style: 'destructive',
                    onPress: () => void save(() => changes.removeCategory(id)),
                },
            ],
        )

    return (
        <Sheet
            title={category ? 'edit category' : 'new category'}
            canSave={wanted !== '' && !taken}
            saving={saving}
            onSave={() =>
                void save(() =>
                    changes.saveCategory({
                        ...(category && { id: category.id }),
                        name: name.trim(),
                        icon,
                        isNonFood,
                    }),
                )
            }
        >
            <Label>name</Label>
            <Field
                value={name}
                onChangeText={setName}
                autoFocus={!category}
                accessibilityLabel="name"
                placeholder="produce"
            />
            {taken && (
                <Text style={[styles.note, { color: theme.alert }]}>
                    you already have a category called {same.name}
                </Text>
            )}

            <Label>icon</Label>
            <View accessibilityRole="radiogroup" style={styles.icons}>
                {icons.map((option) => (
                    <Pressable
                        key={option}
                        accessibilityRole="radio"
                        accessibilityLabel={option}
                        accessibilityState={{ checked: option === icon }}
                        onPress={() => setIcon(option)}
                        style={[
                            styles.icon,
                            option === icon && {
                                backgroundColor: theme.accentSoft,
                                borderColor: theme.accent,
                            },
                        ]}
                    >
                        <Text style={type('heading')}>{option}</Text>
                    </Pressable>
                ))}
            </View>

            <View style={styles.setting}>
                <SettingRow label="not food" hint="such as cleaning supplies">
                    <Switch
                        accessibilityLabel="not food"
                        value={isNonFood}
                        onValueChange={setIsNonFood}
                        trackColor={{ true: theme.accentFill, false: theme.out }}
                    />
                </SettingRow>
            </View>

            {category && (
                <Button
                    label="delete category"
                    look="danger"
                    icon="trash"
                    enabled={!saving}
                    onPress={() => remove(category.id)}
                    style={{ marginTop: space.xl }}
                />
            )}
        </Sheet>
    )
}

const styles = StyleSheet.create({
    note: { ...type('small'), marginTop: space.sm },
    icons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
    icon: {
        width: size.field,
        height: size.field,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: 'transparent',
        borderRadius: radius.control,
    },
    setting: { marginTop: space.xl },
})
