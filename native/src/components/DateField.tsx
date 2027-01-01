import DateTimePicker from '@react-native-community/datetimepicker'
import { useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { dateToDay, dayToDate } from '../lib/days'
import { fonts, useTheme } from '../theme'

interface DateFieldProps {
    /** A day (lib/days.ts), or '' for none. */
    value: string
    onChange: (day: string) => void
}

export function DateField({ value, onChange }: DateFieldProps) {
    const theme = useTheme()
    const [open, setOpen] = useState(false)
    const text = (label: string, onPress: () => void) => (
        <Pressable accessibilityRole="button" onPress={onPress} style={styles.button}>
            <Text style={[styles.text, { color: theme.accent }]}>{label}</Text>
        </Pressable>
    )
    const picker = (
        <DateTimePicker
            value={value ? dayToDate(value) : new Date()}
            mode="date"
            display="default"
            accentColor={theme.accentFill}
            onValueChange={(_event, date) => {
                setOpen(false)
                onChange(dateToDay(date))
            }}
            onDismiss={() => setOpen(false)}
        />
    )
    // iPhone's picker is a button of its own; Android's is a dialog, opened from one.
    if (Platform.OS === 'ios') {
        return value ? (
            <View style={styles.row}>
                {picker}
                {text('clear', () => onChange(''))}
            </View>
        ) : (
            text('add a date', () => onChange(dateToDay(new Date())))
        )
    }
    return (
        <View style={styles.row}>
            {text(value ? dayToDate(value).toLocaleDateString() : 'add a date', () =>
                setOpen(true),
            )}
            {value !== '' && text('clear', () => onChange(''))}
            {open && picker}
        </View>
    )
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    button: { minHeight: 44, justifyContent: 'center', paddingLeft: 8 },
    text: { fontFamily: fonts.medium, fontSize: 17 },
})
