import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Sortable from 'react-native-sortables'
import { size, useTheme } from '../theme'
import { Icon } from './Icon'
import { useScroll } from './scroll'

interface SortableRowsProps<T> {
    rows: T[]
    keyOf: (row: T) => string
    /** Names a row for VoiceOver. */
    nameOf: (row: T) => string
    onSort: (rows: T[]) => void
    /** What's in a row, after its grip. */
    renderRow: (row: T, index: number) => ReactNode
    /** Goes around a row, such as a card's edges. */
    wrapRow: (content: ReactNode, index: number) => ReactNode
}

/** Rows to put in order by dragging their grips. VoiceOver moves a grip up and down by
 *  swiping, like the phone's other adjustable controls. */
export function SortableRows<T>({ rows, keyOf, nameOf, onSort, ...render }: SortableRowsProps<T>) {
    const theme = useTheme()
    const scroll = useScroll()
    const move = (from: number, by: number) => {
        const to = from + by
        if (to < 0 || to >= rows.length) return
        const next = [...rows]
        next.splice(to, 0, ...next.splice(from, 1))
        onSort(next)
    }
    return (
        <Sortable.Grid
            columns={1}
            data={rows}
            keyExtractor={keyOf}
            onDragEnd={({ data, fromIndex, toIndex }) => fromIndex !== toIndex && onSort(data)}
            customHandle
            dragActivationDelay={0}
            activeItemScale={1.02}
            inactiveItemOpacity={1}
            enableActiveItemSnap={false}
            overDrag="vertical"
            scrollableRef={scroll}
            renderItem={({ item, index }) =>
                render.wrapRow(
                    <>
                        <Sortable.Handle>
                            <View
                                accessible
                                accessibilityRole="adjustable"
                                accessibilityLabel={`move ${nameOf(item)}`}
                                accessibilityValue={{ text: `${index + 1} of ${rows.length}` }}
                                accessibilityActions={[
                                    { name: 'increment' },
                                    { name: 'decrement' },
                                ]}
                                onAccessibilityAction={({ nativeEvent }) =>
                                    move(index, nativeEvent.actionName === 'increment' ? 1 : -1)
                                }
                                style={styles.grip}
                            >
                                <Icon name="grip" size={18} color={theme.ink40} />
                            </View>
                        </Sortable.Handle>
                        {render.renderRow(item, index)}
                    </>,
                    index,
                )
            }
        />
    )
}

const styles = StyleSheet.create({
    grip: {
        width: size.tap,
        height: size.row,
        // Lines the grip up with the row's start, past its own tap area.
        marginLeft: -12,
        alignItems: 'center',
        justifyContent: 'center',
    },
})
