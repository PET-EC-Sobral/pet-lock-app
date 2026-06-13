import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Logo } from '@/components/ui/logo'
import { useAppTheme } from '@/theme/provider'
import { useAuth } from '../context/auth-context'

export function SplashScreen() {
  const { colors } = useAppTheme()
  // biome-ignore lint/suspicious/noExplicitAny: standard react-navigation typings
  const navigation = useNavigation<NativeStackNavigationProp<any>>()
  const { session, adminProfile, isLoading: authLoading } = useAuth()

  const [loadingText, setLoadingText] = useState('Verificando sessão...')
  const [animationDone, setAnimationDone] = useState(false)

  const logoOpacity = useSharedValue(0)
  const logoScale = useSharedValue(0.9)
  const progressWidth = useSharedValue(0)

  useEffect(() => {
    // Logo Animations
    logoOpacity.value = withTiming(1, {
      duration: 800,
      easing: Easing.out(Easing.ease),
    })
    logoScale.value = withTiming(1, {
      duration: 800,
      easing: Easing.out(Easing.ease),
    })

    // Progress Bar Animation
    progressWidth.value = withTiming(1, {
      duration: 1800,
      easing: Easing.inOut(Easing.ease),
    })

    // Simulate different loading stages
    const t1 = setTimeout(() => {
      setLoadingText('Carregando base de dados local...')
    }, 600)

    const t2 = setTimeout(() => {
      setLoadingText('Sincronizando com a nuvem...')
    }, 1200)

    const t3 = setTimeout(() => {
      setAnimationDone(true)
    }, 2000)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [logoOpacity, logoScale, progressWidth])

  useEffect(() => {
    if (animationDone && !authLoading) {
      if (session && adminProfile) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        })
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        })
      }
    }
  }, [animationDone, authLoading, session, adminProfile, navigation])

  const animatedLogoStyle = useAnimatedStyle(() => {
    return {
      opacity: logoOpacity.value,
      transform: [{ scale: logoScale.value }],
    }
  })

  const animatedProgressStyle = useAnimatedStyle(() => {
    return {
      width: `${progressWidth.value * 100}%`,
    }
  })

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View className="flex-1 items-center justify-between py-12 px-6">
        {/* Spacer to push logo down */}
        <View />

        {/* Central Logo and Animations */}
        <Animated.View style={[animatedLogoStyle, { alignItems: 'center' }]}>
          <Logo width={260} height={260 * (137 / 427)} />
          <Text
            style={{
              fontFamily: 'DMSans_500Medium',
              color: colors.mutedForeground,
              fontSize: 14,
              marginTop: 24,
            }}
          >
            Sistema de Fechadura Eletrônica
          </Text>
        </Animated.View>

        {/* Loading Indicator & Version */}
        <View className="w-full items-center gap-6">
          <View className="w-4/5 items-center">
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.mutedForeground,
                fontSize: 12,
                marginBottom: 10,
              }}
            >
              {loadingText}
            </Text>

            {/* Elegant Custom Progress Bar */}
            <View
              style={{
                width: '100%',
                height: 4,
                backgroundColor: colors.border,
                borderRadius: 2,
                overflow: 'hidden',
              }}
            >
              <Animated.View
                style={[
                  animatedProgressStyle,
                  {
                    height: '100%',
                    backgroundColor: colors.primary,
                    borderRadius: 2,
                  },
                ]}
              />
            </View>
          </View>

          <Text
            style={{
              fontFamily: 'JetBrainsMono',
              color: colors.mutedForeground,
              fontSize: 11,
              opacity: 0.7,
            }}
          >
            v1.0.0
          </Text>
        </View>
      </View>
    </SafeAreaView>
  )
}
