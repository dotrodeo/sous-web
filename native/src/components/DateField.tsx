import DateTimePicker from '@react-native-community/datetimepicker'
import { useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { dateToDay, dayToDate } from '../lib/days'
import { space, useTheme } from '../theme'
import { Button } from './Buttons'

interface DateFieldProps {
    /** A day (lib/days.ts), or '' for none. */
    value: string
    onChange: (day: string) => void
}

export function DateField({ value, onChange }: DateFieldProps) {
    const theme = useTheme()
    const [open, setOpen] = useState(false)
    const text = (label: string, onPress: () => void) => (
        <Button label={label} look="plain" shape="inline" onPress={onPress} />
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
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
})
