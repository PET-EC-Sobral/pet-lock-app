import './global.css'
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans'
import { NavigationContainer } from '@react-navigation/native'
import { useFonts } from 'expo-font'
import { AuthProvider } from './features/auth/context/auth-context'
import { LockConnectionProvider } from './features/locks/context/lock-connection-context'
import { RootNavigator } from './navigation'
import { ThemeProvider } from './theme/provider'
import { LogBox } from 'react-native'

LogBox.ignoreLogs([
  'new NativeEventEmitter() was called with a non-null argument without the required addListener method',
  'new NativeEventEmitter() was called with a non-null argument without the required removeListeners method',
])

export default function App() {
  useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  })

  return (
    <ThemeProvider>
      <AuthProvider>
        <LockConnectionProvider>
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
        </LockConnectionProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
