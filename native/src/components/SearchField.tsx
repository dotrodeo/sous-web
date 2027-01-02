import { useImperativeHandle, useRef, type ComponentRef, type Ref } from 'react'
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native'
import { radius, size, space, type, useTheme } from '../theme'
import { IconButton } from './Buttons'
import { Icon, type IconName } from './Icon'

/** The text field itself, to focus it. */
export type Field = ComponentRef<typeof TextInput>

interface SearchFieldProps extends TextInputProps {
    ref?: Ref<Field>
    icon: IconName
    value: string
    onChangeText: (text: string) => void
    placeholder: string
}

export function SearchField({
    ref,
    icon,
    value,
    onChangeText,
    placeholder,
    ...props
}: SearchFieldProps) {
    const theme = useTheme()
    const input = useRef<Field>(null)
    useImperativeHandle(ref, () => input.current!, [])
    return (
        <View style={[styles.field, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <Icon name={icon} color={theme.ink40} />
            <TextInput
                ref={input}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                accessibilityLabel={placeholder}
                placeholderTextColor={theme.ink40}
                autoCapitalize="none"
                {...props}
                style={[styles.input, { color: theme.ink }]}
            />
            {value !== '' && (
                <IconButton
                    icon="clear"
                    label="clear"
                    size={18}
                    color={theme.ink40}
                    onPress={() => {
                        onChangeText('')
                        input.current?.blur()
                    }}
                />
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    field: {
        flexDirection: 'row',
        alignItems: 'center',
        height: size.field,
        paddingLeft: space.xl,
        paddingRight: space.xs,
        borderWidth: 1.5,
        borderRadius: radius.pill,
    },
    input: {
        ...type('body'),
        textTransform: 'none',
        flex: 1,
        height: '100%',
        paddingHorizontal: space.md,
    },
})
