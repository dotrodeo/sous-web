import { ClerkProvider } from '@clerk/expo'
import { resourceCache } from '@clerk/expo/resource-cache'
import { tokenCache } from '@clerk/expo/token-cache'
import { Jost_400Regular } from '@expo-google-fonts/jost/400Regular'
import { Jost_500Medium } from '@expo-google-fonts/jost/500Medium'
import { Jost_700Bold } from '@expo-google-fonts/jost/700Bold'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { CLERK_PUBLISHABLE_KEY } from './config'
import { queryClient, savedCopy } from './lib/client'
import { watchDevice } from './lib/device'
import { useSession } from './lib/useSession'
import { ListScreen } from './screens/ListScreen'
import { SignInScreen } from './screens/SignInScreen'
import { SessionProvider } from './SessionProvider'

void SplashScreen.preventAutoHideAsync()
watchDevice()

export function App() {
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
                    <SafeAreaProvider>
                        <Root />
                    </SafeAreaProvider>
                </SessionProvider>
            </PersistQueryClientProvider>
        </ClerkProvider>
    )
}

function Root() {
    const session = useSession()
    const [fontsLoaded, fontError] = useFonts({ Jost_400Regular, Jost_500Medium, Jost_700Bold })
    const ready = (fontsLoaded || fontError != null) && session.status !== 'starting'

    useEffect(() => {
        if (ready) void SplashScreen.hideAsync()
    }, [ready])

    if (!ready || session.status === 'forget') return null
    return (
        <>
            {/* Both screens have the yellow header behind the clock. */}
            <StatusBar style="dark" />
            {session.status === 'signedIn' ? <ListScreen /> : <SignInScreen />}
        </>
    )
}
