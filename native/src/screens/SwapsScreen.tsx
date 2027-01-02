import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { RoundButton } from '../components/Buttons'
import { Icon } from '../components/Icon'
import { CardRow } from '../components/Rows'
import { EmptyNote, TabScreen } from '../components/Screen'
import { useRecipes } from '../lib/recipes'
import { pressedStyle, size, space, type, useTheme } from '../theme'

/** The household's groups of ingredients to use in place of each other. */
export function SwapsScreen() {
    const theme = useTheme()
    const { swapsQuery, swapGroups } = useRecipes()
    return (
        <TabScreen
            pushed
            title="swaps"
            summary="if you’re out of one and have another, the recipe is ready to cook"
            actions={
                swapsQuery.data && (
                    <RoundButton
                        icon="add"
                        label="add swaps"
                        onPress={() => router.push('/swap')}
                    />
                )
            }
        >
            <View style={{ height: space.md }} />
            {swapGroups.length === 0 && (
                <EmptyNote query={swapsQuery}>
                    no swaps yet. tap + to add some, such as peanut oil for vegetable oil.
                </EmptyNote>
            )}
            {swapGroups.map((group, index) => (
                <CardRow key={group.id} first={index === 0} last={index === swapGroups.length - 1}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityHint="edits them"
                        onPress={() => router.push({ pathname: '/swap', params: { id: group.id } })}
                        style={({ pressed }) => [styles.row, pressed && pressedStyle]}
                    >
                        <View style={{ flex: 1 }}>
                            <Text style={[type('body', 'medium'), { color: theme.ink }]}>
                                {group.name}
                            </Text>
                            <Text style={[type('small'), { color: theme.ink60 }]}>
                                {group.items.join(', ')}
                            </Text>
                        </View>
                        <Icon name="next" size={16} color={theme.ink40} />
                    </Pressable>
                </CardRow>
            ))}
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
        paddingVertical: space.sm,
        paddingRight: space.md,
    },
})
