import { ClerkProvider } from '@clerk/expo'
import { resourceCache } from '@clerk/expo/resource-cache'
import { tokenCache } from '@clerk/expo/token-cache'
import { Jost_400Regular } from '@expo-google-fonts/jost/400Regular'
import { Jost_500Medium } from '@expo-google-fonts/jost/500Medium'
import { Jost_600SemiBold } from '@expo-google-fonts/jost/600SemiBold'
import { Jost_700Bold } from '@expo-google-fonts/jost/700Bold'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { CLERK_PUBLISHABLE_KEY } from '../config'
import { queryClient, savedCopy } from '../lib/client'
import { watchTimers } from '../lib/cookTimers'
import { watchDevice } from '../lib/device'
import { watchPantry } from '../lib/outsideApp'
import { useSiriRequests } from '../lib/siri'
import { TopNotes } from '../components/TopNotes'
import { useSession } from '../lib/useSession'
import { SessionProvider } from '../SessionProvider'
import { useTheme } from '../theme'

void SplashScreen.preventAutoHideAsync()
watchDevice()
watchTimers()
watchPantry(queryClient)

/** A link to any other screen opens with the tabs under it, so there's a way back. */
// eslint-disable-next-line react-refresh/only-export-components -- where Expo Router reads it
export const unstable_settings = { anchor: '(tabs)' }

export default function RootLayout() {
    return (
        <ClerkProvider
            publishableKey={CLERK_PUBLISHABLE_KEY}
            tokenCache={tokenCache}
            // Lets Clerk start from what it last knew when there's no connection.
            __experimental_resourceCache={resourceCache}
        >
            <PersistQueryClientProvider
                client={queryClient}
                persistOptions={savedCopy.persistOptions}
            >
                <SessionProvider>
                    <Screens />
                </SessionProvider>
            </PersistQueryClientProvider>
        </ClerkProvider>
    )
}

function Screens() {
    const session = useSession()
    const theme = useTheme()
    const [fontsLoaded, fontError] = useFonts({
        Jost_400Regular,
        Jost_500Medium,
        Jost_600SemiBold,
        Jost_700Bold,
    })
    const ready = (fontsLoaded || fontError != null) && session.status !== 'starting'

    useEffect(() => {
        if (ready) void SplashScreen.hideAsync()
    }, [ready])

    if (!ready || session.status === 'forget') return null
    const signedIn = session.status === 'signedIn'
    return (
        <GestureHandlerRootView>
            <Stack
                screenOptions={{
                    headerShown: false,
                    // Every full screen has the yellow header behind the clock.
                    statusBarStyle: 'dark',
                    contentStyle: { backgroundColor: theme.canvas },
                }}
            >
                <Stack.Protected guard={signedIn}>
                    <Stack.Screen name="(tabs)" />
                    <Stack.Screen name="recipe/[id]" />
                    <Stack.Screen
                        name="cook/[id]"
                        options={{
                            animation: 'slide_from_bottom',
                            // Swiping sideways moves between steps.
                            gestureEnabled: false,
                            statusBarStyle: 'light',
                        }}
                    />
                    <Stack.Screen name="item" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="made" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="match" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="recipe-edit" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="plan-add" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="plan-day" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="plan-shop" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="meal" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="categories" />
                    <Stack.Screen name="category" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="matches" />
                    <Stack.Screen name="swaps" />
                    <Stack.Screen name="swap" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="share-household" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="join-household" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="delete-account" options={{ presentation: 'modal' }} />
                </Stack.Protected>
                <Stack.Protected guard={!signedIn}>
                    <Stack.Screen name="sign-in" />
                </Stack.Protected>
            </Stack>
            {signedIn && <TopNotes />}
            {signedIn && <SiriRequests />}
        </GestureHandlerRootView>
    )
}

function SiriRequests() {
    useSiriRequests()
    return null
}
