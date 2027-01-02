// A cooking timer on the Lock Screen and in the Dynamic Island.
import { Button, HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui'
import {
    activityBackgroundTint,
    background,
    buttonStyle,
    font,
    foregroundStyle,
    frame,
    lineLimit,
    minimumScaleFactor,
    monospacedDigit,
    multilineTextAlignment,
    padding,
    shapes,
} from '@expo/ui/swift-ui/modifiers'
import {
    addUserInteractionListener,
    createLiveActivity,
    type LiveActivityEnvironment,
} from 'expo-widgets'
import type { TimerActivities, TimerActivityProps } from '../lib/lockScreenTimers'

const SOURCE = 'TimerActivity'

/** Runs on its own in the widget, where nothing outside the function exists except
 *  @expo/ui: everything it shows comes in the props. Sizes are text, space and radius from
 *  the design system, and Jost is added to the widget by plugins/withWidgetFonts.js. */
// eslint-disable-next-line react-refresh/only-export-components -- not a React component
function TimerCard(props: TimerActivityProps, environment: LiveActivityEnvironment) {
    'widget'
    const { colors } = props
    // iOS marks it stale when its time is up, even if Soupson is closed.
    const done = props.state === 'done' || (props.state === 'running' && environment.isStale)
    const medium = (size: number) => font({ family: 'Jost-Medium', size })
    const semibold = (size: number) => font({ family: 'Jost-SemiBold', size })

    const time = (size: number, width: number) => {
        const look = [
            semibold(size),
            monospacedDigit(),
            foregroundStyle(done ? colors.mark : colors.ink),
            multilineTextAlignment('trailing'),
            lineLimit(1),
            minimumScaleFactor(0.7),
            // A running clock takes all the room there is unless it's told not to.
            frame({ width, alignment: 'trailing' }),
        ]
        if (done) return <Text modifiers={look}>0:00</Text>
        if (props.state === 'paused') return <Text modifiers={look}>{props.left}</Text>
        return (
            <Text
                modifiers={look}
                timerInterval={{ lower: new Date(props.from), upper: new Date(props.endsAt) }}
            />
        )
    }

    const button = (action: string, label: string) => (
        <Button target={action + ':' + props.id} modifiers={[buttonStyle('plain')]}>
            <Text
                modifiers={[
                    medium(17),
                    foregroundStyle(colors.ink),
                    frame({ maxWidth: Infinity, minHeight: 44 }),
                    background(colors.button, shapes.capsule()),
                ]}
            >
                {label}
            </Text>
        </Button>
    )
    const buttons = (
        <HStack spacing={8}>
            {props.state === 'paused'
                ? button('resume', 'resume')
                : done
                  ? button('stop', 'stop')
                  : button('pause', 'pause')}
            {props.state === 'paused' ? button('stop', 'stop') : button('more', '+1 min')}
        </HStack>
    )

    const status = done ? 'time’s up' : props.state === 'paused' ? 'paused' : props.detail
    const words = (
        <VStack alignment="leading" spacing={2}>
            <Text modifiers={[semibold(20), foregroundStyle(colors.ink), lineLimit(1)]}>
                {props.label}
            </Text>
            <Text modifiers={[medium(15), foregroundStyle(colors.dim), lineLimit(1)]}>
                {status}
            </Text>
        </VStack>
    )
    const icon = (size: number) => (
        <Image
            systemName={done ? 'bell.fill' : props.state === 'paused' ? 'pause.fill' : 'timer'}
            size={size}
            color={colors.mark}
        />
    )

    return {
        banner: (
            <VStack
                spacing={12}
                modifiers={[padding({ all: 16 }), activityBackgroundTint(colors.fill)]}
            >
                <HStack spacing={12}>
                    {words}
                    <Spacer minLength={0} />
                    {props.long ? time(32, 128) : time(44, 128)}
                </HStack>
                {buttons}
            </VStack>
        ),
        bannerSmall: (
            <HStack
                spacing={8}
                modifiers={[padding({ all: 12 }), activityBackgroundTint(colors.fill)]}
            >
                {words}
                <Spacer minLength={0} />
                {time(26, props.long ? 104 : 76)}
            </HStack>
        ),
        compactLeading: icon(17),
        compactTrailing: time(15, props.long ? 60 : 44),
        minimal: icon(15),
        expandedLeading: <HStack modifiers={[padding({ leading: 8 })]}>{words}</HStack>,
        expandedTrailing: props.long ? time(26, 104) : time(32, 96),
        expandedBottom: buttons,
    }
}

const activity = createLiveActivity<TimerActivityProps>(SOURCE, TimerCard)

export const timerActivities: TimerActivities | null = activity

/** Calls back with the button's target. It works while Soupson is running, also in the
 *  background, but not once iOS has closed it. */
export function onTimerButton(listener: (target: string) => void) {
    addUserInteractionListener(({ target }) => listener(target))
}
