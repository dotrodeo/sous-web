import { createContext, use } from 'react'
import type Animated from 'react-native-reanimated'
import type { AnimatedRef } from 'react-native-reanimated'

/** What a screen's content scrolls in, for dragging a row past the edge of the screen. */
export const ScrollContext = createContext<AnimatedRef<Animated.ScrollView> | undefined>(undefined)

export const useScroll = () => use(ScrollContext)
