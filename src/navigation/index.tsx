import {
  type BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs'
import { useLinkBuilder } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import {
  History,
  HomeIcon,
  type LucideProps,
  Settings as SettingsIcon,
  UsersIcon,
} from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { type LayoutChangeEvent, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { ForgotPasswordScreen } from '@/features/auth/screens/forgot-password'
import { LoginScreen } from '@/features/auth/screens/login'
import { SplashScreen } from '@/features/auth/screens/splash'
import { PendingCommandsScreen } from '@/features/commands/screens/pending-commands'
import { EnrollFingerprintScreen } from '@/features/credentials/screens/enroll-fingerprint'
import { EnrollRfidScreen } from '@/features/credentials/screens/enroll-rfid'
import { HomeScreen } from '@/features/dashboard/screens/home'
import { HistoryListScreen } from '@/features/history/screens/history-list'
import { LockConnectionScreen } from '@/features/locks/screens/lock-connection'
import { AdminsManagementScreen } from '@/features/settings/screens/admins-management'
import { SettingsScreen } from '@/features/settings/screens/settings'
import { TechnicalLogsScreen } from '@/features/settings/screens/technical-logs'
import { UsersListScreen } from '@/features/users/screens/users-list'
import { useAppTheme } from '@/theme/provider'
import { TabBarButton } from './components/tab-bar-button'

function MyTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors } = useAppTheme()
  const { buildHref } = useLinkBuilder()

  const [dimensions, setDimensions] = useState({ width: 96, height: 100 })

  const buttonWidth = dimensions.width / state.routes.length

  const onTabbarLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout
    setDimensions({ width, height })
  }

  const tabPositionX = useSharedValue(0)

  const animatedTabStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: tabPositionX.value }],
    }
  })

  useEffect(() => {
    tabPositionX.value = withSpring(state.index * buttonWidth, {
      damping: 60,
      stiffness: 500,
    })
  }, [state.index, buttonWidth, tabPositionX])

  const icon = {
    index: (props: LucideProps) => <HomeIcon {...props} />,
    users: (props: LucideProps) => <UsersIcon {...props} />,
    history: (props: LucideProps) => <History {...props} />,
    settings: (props: LucideProps) => <SettingsIcon {...props} />,
  }

  return (
    <View
      onLayout={onTabbarLayout}
      style={{
        position: 'absolute',
        flexDirection: 'row',
        backgroundColor: colors.background,
        justifyContent: 'space-between',
        alignItems: 'center',
        bottom: 32,
        left: '50%',
        transform: [{ translateX: '-50%' }],
        borderRadius: 48,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: colors.border,
        width: 'auto',
      }}
    >
      <Animated.View
        style={[
          animatedTabStyle,
          {
            position: 'absolute',
            backgroundColor: colors.primary,
            borderRadius: 48,
            marginHorizontal: 12,
            height: dimensions.height - 18,
            width: buttonWidth - 24,
          },
        ]}
      />
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key]
        const isFocused = state.index === index
        const color = isFocused ? colors.background : colors.mutedForeground
        const labelText =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name
        const label =
          typeof options.tabBarLabel === 'function'
            ? options.tabBarLabel({
                focused: isFocused,
                color,
                position: 'below-icon',
                children: labelText,
              })
            : labelText

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          })

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params)
          }
        }

        const onLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          })
        }

        return (
          <TabBarButton
            key={route.key}
            href={buildHref(route.name, route.params)}
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            testID={options.tabBarButtonTestID}
            onPress={onPress}
            onLongPress={onLongPress}
            label={label}
            color={color}
            isFocused={isFocused}
            icon={icon[route.name as keyof typeof icon]({ color, size: 24 })}
          />
        )
      })}
    </View>
  )
}

const Tab = createBottomTabNavigator()

export function MyTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <MyTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen
        name="index"
        component={HomeScreen}
        options={{ title: 'Inicio' }}
      />
      <Tab.Screen
        name="users"
        component={UsersListScreen}
        options={{ title: 'Usuários' }}
      />
      <Tab.Screen
        name="history"
        component={HistoryListScreen}
        options={{ title: 'Histórico' }}
      />
      <Tab.Screen
        name="settings"
        component={SettingsScreen}
        options={{ title: 'Config.' }}
      />
    </Tab.Navigator>
  )
}

const Stack = createNativeStackNavigator()

export function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="LockConnection" component={LockConnectionScreen} />
      <Stack.Screen name="EnrollRfid" component={EnrollRfidScreen} />
      <Stack.Screen
        name="EnrollFingerprint"
        component={EnrollFingerprintScreen}
      />
      <Stack.Screen name="PendingCommands" component={PendingCommandsScreen} />
      <Stack.Screen
        name="AdminsManagement"
        component={AdminsManagementScreen}
      />
      <Stack.Screen name="TechnicalLogs" component={TechnicalLogsScreen} />
      <Stack.Screen name="Main" component={MyTabs} />
    </Stack.Navigator>
  )
}
