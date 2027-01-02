// The shopping list, on the Home Screen and the Lock Screen.
import { HStack, Image, Link, Spacer, Text, VStack } from '@expo/ui/swift-ui'
import {
    containerBackground,
    font,
    foregroundStyle,
    frame,
    lineLimit,
    widgetURL,
} from '@expo/ui/swift-ui/modifiers'
import { createWidget, type WidgetEnvironment } from 'expo-widgets'
import type { ListWidgetProps } from '../lib/listWidget'
import type { ListWidgetHandle } from './listWidget'

/** Like the timer card, it runs on its own in the widget: no imports but @expo/ui. */
// eslint-disable-next-line react-refresh/only-export-components -- not a React component
function ListCard(props: ListWidgetProps, environment: WidgetEnvironment) {
    'widget'
    const colors = environment.colorScheme === 'dark' ? props.dark : props.light
    const medium = (size: number) => font({ family: 'Jost-Medium', size })
    const semibold = (size: number) => font({ family: 'Jost-SemiBold', size })
    const family = environment.widgetFamily
    const left = frame({ maxWidth: Infinity, alignment: 'leading' })

    // The Lock Screen draws everything in one color.
    if (family === 'accessoryRectangular') {
        return (
            <VStack
                alignment="leading"
                spacing={0}
                modifiers={[
                    left,
                    widgetURL('soupson://list'),
                    containerBackground('transparent', 'widget'),
                ]}
            >
                <Text modifiers={[semibold(15), lineLimit(1)]}>
                    {props.count > 0 ? props.count + ' to buy' : 'list'}
                </Text>
                <Text modifiers={[medium(15), lineLimit(2)]}>
                    {props.count > 0 ? props.items.join(', ') : props.note}
                </Text>
            </VStack>
        )
    }

    const small = family === 'systemSmall'
    const columns = family === 'systemMedium' ? 2 : 1
    const rows = family === 'systemLarge' ? 11 : 3
    const room = rows * columns
    // The last line, when there's something to say.
    const last = props.old || props.count > room ? 1 : 0
    const shown = props.items.slice(0, room - last)
    const more = props.count - shown.length

    const line = (name: string) => (
        <HStack key={name} spacing={8} modifiers={[left]}>
            <Image systemName="circle" size={13} color={colors.mark} />
            <Text modifiers={[medium(15), foregroundStyle(colors.ink), lineLimit(1)]}>{name}</Text>
        </HStack>
    )
    const lines = shown.map(line)
    if (last > 0 && props.count > 0) {
        lines.push(
            <Text
                key="last"
                modifiers={[medium(15), foregroundStyle(colors.dim), lineLimit(1), left]}
            >
                {props.old ? 'open to update' : 'and ' + more + ' more'}
            </Text>,
        )
    }
    const column = (from: number) => (
        <VStack key={String(from)} alignment="leading" spacing={4} modifiers={[left]}>
            {lines.slice(from, from + rows)}
        </VStack>
    )

    return (
        <VStack
            alignment="leading"
            spacing={8}
            modifiers={[
                frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
                widgetURL('soupson://list'),
                containerBackground(colors.surface, 'widget'),
            ]}
        >
            <HStack spacing={8}>
                <Text modifiers={[semibold(20), foregroundStyle(colors.ink), lineLimit(1)]}>
                    {props.count > 0 ? props.count + ' to buy' : 'list'}
                </Text>
                <Spacer minLength={0} />
                {small ? null : (
                    <Link destination="soupson://list?add=1">
                        <Image systemName="plus.circle.fill" size={26} color={colors.accent} />
                    </Link>
                )}
            </HStack>
            {props.count > 0 ? (
                <HStack alignment="top" spacing={12}>
                    {columns === 2 && lines.length > rows ? [column(0), column(rows)] : column(0)}
                </HStack>
            ) : (
                <Text modifiers={[medium(15), foregroundStyle(colors.dim)]}>{props.note}</Text>
            )}
        </VStack>
    )
}

export const listWidget: ListWidgetHandle | null = createWidget<ListWidgetProps>(
    'ListWidget',
    ListCard,
)
