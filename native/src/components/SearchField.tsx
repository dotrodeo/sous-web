import { useRef, type ComponentRef } from 'react'
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native'
import { fonts, useTheme } from '../theme'
import { Icon, type IconName } from './Icon'
import { IconButton } from './Screen'

interface SearchFieldProps extends TextInputProps {
    icon: IconName
    value: string
    onChangeText: (text: string) => void
    placeholder: string
}

export function SearchField({
    icon,
    value,
    onChangeText,
    placeholder,
    ...props
}: SearchFieldProps) {
    const theme = useTheme()
    const input = useRef<ComponentRef<typeof TextInput>>(null)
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
        height: 52,
        marginHorizontal: 16,
        marginTop: 14,
        paddingLeft: 16,
        borderWidth: 1,
        borderRadius: 18,
    },
    input: {
        flex: 1,
        height: '100%',
        paddingHorizontal: 10,
        fontFamily: fonts.regular,
        fontSize: 18,
    },
})
