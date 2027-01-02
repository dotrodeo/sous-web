import qrcode from 'qrcode-generator'
import { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { colors } from '@shared/design/tokens'
import { radius, space } from '../theme'

/** The side of one square, in points: whole, so that no lines show between them. */
const CELL = 8

interface Bar {
    row: number
    start: number
    length: number
}

/** A code as the bars of dark squares in each row. */
function bars(value: string): { count: number; bars: Bar[] } {
    const code = qrcode(0, 'M')
    code.addData(value)
    code.make()
    const count = code.getModuleCount()
    const found: Bar[] = []
    for (let row = 0; row < count; row++) {
        for (let start = 0; start < count; start++) {
            let length = 0
            while (start + length < count && code.isDark(row, start + length)) length++
            if (length) found.push({ row, start, length })
            start += length
        }
    }
    return { count, bars: found }
}

/** A QR code, dark on white in dark mode too, because not every scanner reads it reversed. */
export function QrCode({ value, label }: { value: string; label: string }) {
    const code = useMemo(() => bars(value), [value])
    return (
        <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={label}
            style={[styles.frame, { backgroundColor: colors.light.surface }]}
        >
            <View style={{ width: code.count * CELL, height: code.count * CELL }}>
                {code.bars.map(({ row, start, length }) => (
                    <View
                        key={`${row}-${start}`}
                        style={{
                            position: 'absolute',
                            top: row * CELL,
                            left: start * CELL,
                            width: length * CELL,
                            height: CELL,
                            backgroundColor: colors.light.ink,
                        }}
                    />
                ))}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    // The white edge is part of the code: scanners need four squares of it.
    frame: { alignSelf: 'center', padding: space.xxl + space.sm, borderRadius: radius.card },
})
