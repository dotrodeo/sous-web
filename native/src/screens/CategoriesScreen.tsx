import { router } from 'expo-router'
import { useMemo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { DEFAULT_CATEGORY_ICON, inOrder } from '@shared/categories'
import { RoundButton } from '../components/Buttons'
import { Badge, CardRow } from '../components/Rows'
import { EmptyNote, TabScreen } from '../components/Screen'
import { SortableRows } from '../components/SortableRows'
import { usePantry } from '../lib/household'
import { useSettingsChanges } from '../lib/settings'
import { useSave } from '../lib/useSave'
import { pressedStyle, size, space, type, useTheme } from '../theme'

/** The sections of the list and the pantry, in the order they're shown. */
export function CategoriesScreen() {
    const theme = useTheme()
    const pantry = usePantry()
    const { sortCategories } = useSettingsChanges()
    const { save } = useSave()
    const categories = useMemo(() => inOrder(pantry.categories), [pantry.categories])

    return (
        <TabScreen
            pushed
            title="categories"
            summary="drag to match the way you walk through the store"
            actions={
                pantry.ready && (
                    <RoundButton
                        icon="add"
                        label="add a category"
                        onPress={() => router.push('/category')}
                    />
                )
            }
        >
            <View style={{ height: space.md }} />
            {categories.length === 0 && <EmptyNote>no categories yet. tap + to add one.</EmptyNote>}
            <SortableRows
                rows={categories}
                keyOf={(c) => String(c.id)}
                nameOf={(c) => c.name}
                onSort={(sorted) =>
                    void save(
                        () => sortCategories(sorted.map((c) => c.id)),
                        () => {},
                    )
                }
                wrapRow={(content, index) => (
                    <CardRow first={index === 0} last={index === categories.length - 1}>
                        {content}
                    </CardRow>
                )}
                renderRow={(category) => (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityHint="edits it"
                        onPress={() =>
                            router.push({ pathname: '/category', params: { id: category.id } })
                        }
                        style={({ pressed }) => [styles.row, pressed && pressedStyle]}
                    >
                        <Text style={type('title')}>{category.icon ?? DEFAULT_CATEGORY_ICON}</Text>
                        <Text style={[styles.name, { color: theme.ink }]}>{category.name}</Text>
                        {category.isNonFood && <Badge>non-food</Badge>}
                    </Pressable>
                )}
            />
        </TabScreen>
    )
}

const styles = StyleSheet.create({
    row: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: size.row,
        paddingRight: space.md,
    },
    name: { ...type('body', 'medium'), flex: 1 },
})
