import { Pressable, StyleSheet, View } from 'react-native'
import { INGREDIENT_STATUS_LABEL, type IngredientStatus } from '@shared/cooking'
import { pressedStyle, radius, size, space, useTheme } from '../theme'
import { Icon } from './Icon'
import { Badge } from './Rows'

/** Whether there's some in the kitchen; tap to put it on the list or take it off. */
export function ShopButton(props: { status: IngredientStatus; name: string; onPress: () => void }) {
    const theme = useTheme()
    const { status } = props
    const settled = status === 'stock' || status === 'untracked'
    const look = {
        stock: { icon: 'check', color: theme.stocked, fill: theme.chip },
        untracked: { icon: 'check', color: theme.ink40, fill: theme.chip },
        list: { icon: 'cart', color: theme.accent, fill: theme.accentSoft },
        add: { icon: 'add', color: theme.ink60, fill: theme.chip },
        unparsed: { icon: 'unmatched', color: theme.ink40, fill: theme.chip },
    } as const
    return (
        <Pressable
            accessibilityRole={settled ? 'image' : 'button'}
            accessibilityLabel={`${props.name}: ${INGREDIENT_STATUS_LABEL[status]}`}
            disabled={settled}
            onPress={props.onPress}
            style={({ pressed }) => [styles.shop, pressed && pressedStyle]}
        >
            {status === 'low' ? (
                <Badge tone="low">low</Badge>
            ) : (
                <View style={[styles.status, { backgroundColor: look[status].fill }]}>
                    <Icon name={look[status].icon} size={15} color={look[status].color} />
                </View>
            )}
        </Pressable>
    )
}

const styles = StyleSheet.create({
    shop: {
        width: size.tap + space.md,
        alignSelf: 'stretch',
        alignItems: 'center',
        justifyContent: 'center',
    },
    status: {
        width: size.tile,
        height: size.tile,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.pill,
    },
})
