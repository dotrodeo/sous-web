import { useEffect, useRef, useState } from 'react'
import { StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native'
import { textRow, type EditRow } from '@shared/recipeEdit'
import { size, space, type, useTheme } from '../theme'
import { Button, IconButton } from './Buttons'

interface RowFieldsProps {
    rows: EditRow[]
    onChange: (change: (rows: EditRow[]) => EditRow[]) => void
    /** A row with other text. */
    retype?: (row: EditRow, text: string) => EditRow
    /** What a row is: 'ingredient'. */
    name: string
    placeholder: string
    numbered?: boolean
}

/** A list typed one row at a time: return starts the next row, backspace in a blank one
 *  goes back, and pasting several lines makes a row of each. */
export function RowFields(props: RowFieldsProps) {
    const { rows, onChange, name, placeholder, numbered } = props
    const { retype = (row, text) => ({ ...row, text }) } = props
    const theme = useTheme()
    const inputs = useRef(new Map<string, TextInputInstance>())
    /** The row to type in next, once it's there. */
    const [next, setNext] = useState<string>()
    useEffect(() => {
        if (next) inputs.current.get(next)?.focus()
    }, [next])

    const insertAfter = (index: number, ...added: EditRow[]) => {
        onChange((now) => [...now.slice(0, index + 1), ...added, ...now.slice(index + 1)])
        setNext(added.at(-1)?.id)
    }
    const remove = (row: EditRow) =>
        onChange((now) => (now.length > 1 ? now.filter((r) => r.id !== row.id) : [textRow()]))

    const typed = (row: EditRow, index: number, text: string) => {
        const [first, ...more] = text.split(/\s*\n\s*/)
        onChange((now) => now.map((r) => (r.id === row.id ? retype(r, first) : r)))
        const added = more.filter(Boolean).map((line) => retype(textRow(), line))
        if (added.length) insertAfter(index, ...added)
    }

    return (
        <>
            {rows.map((row, index) => (
                <View key={row.id} style={[styles.row, { borderColor: theme.line }]}>
                    {numbered && (
                        <Text style={[styles.number, { color: theme.accent }]}>{index + 1}</Text>
                    )}
                    <View style={{ flex: 1 }}>
                        <TextInput
                            ref={(input) => {
                                if (input) inputs.current.set(row.id, input)
                                return () => void inputs.current.delete(row.id)
                            }}
                            value={row.text}
                            onChangeText={(text) => typed(row, index, text)}
                            placeholder={index === 0 ? placeholder : undefined}
                            placeholderTextColor={theme.ink40}
                            accessibilityLabel={`${name} ${index + 1}`}
                            multiline
                            scrollEnabled={false}
                            autoCapitalize="none"
                            returnKeyType="next"
                            submitBehavior="submit"
                            onSubmitEditing={() => {
                                const after = rows[index + 1]
                                if (after && !after.text) setNext(after.id)
                                else insertAfter(index, textRow())
                            }}
                            onKeyPress={({ nativeEvent: { key } }) => {
                                if (key !== 'Backspace' || row.text || rows.length < 2) return
                                setNext(rows[index - 1]?.id)
                                remove(row)
                            }}
                            style={[styles.input, { color: theme.ink }]}
                        />
                        {row.optional && (
                            <Text style={[styles.optional, { color: theme.ink60 }]}>optional</Text>
                        )}
                    </View>
                    {row.text !== '' && (
                        <IconButton
                            icon="close"
                            size={16}
                            label={`remove ${name} ${index + 1}`}
                            color={theme.ink40}
                            onPress={() => remove(row)}
                        />
                    )}
                </View>
            ))}
            <Button
                label={`add ${name}`}
                look="plain"
                shape="inline"
                icon="add"
                onPress={() => insertAfter(rows.length - 1, textRow())}
                style={{ alignSelf: 'flex-start' }}
            />
        </>
    )
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderBottomWidth: 1 },
    number: { ...type('title', 'bold'), minWidth: space.xl },
    input: {
        ...type('body'),
        textTransform: 'none',
        minHeight: size.row,
        paddingTop: space.lg,
        paddingBottom: space.lg,
    },
    optional: { ...type('small'), marginTop: -space.md, marginBottom: space.md },
})
