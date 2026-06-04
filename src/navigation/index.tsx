import {
  type BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs'
import { useLinkBuilder } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { HomeIcon, type LucideProps, UsersIcon } from 'lucide-react-native'
import { useState } from 'react'
import { type LayoutChangeEvent, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { LoginScreen } from '@/features/auth/screens/login'
import { HomeScreen } from '@/features/dashboard/screens/home'
import { ProfileScreen } from '@/features/users/screens/profile'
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

  const icon = {
    index: (props: LucideProps) => <HomeIcon {...props} />,
    users: (props: LucideProps) => <UsersIcon {...props} />,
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
        bottom: 50,
        left: '50%',
        transform: [{ translateX: '-50%' }],
        borderRadius: 48,
        paddingVertical: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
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
          tabPositionX.value = withSpring(index * buttonWidth, {
            damping: 60,
            stiffness: 500,
          })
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
    <Tab.Navigator tabBar={(props) => <MyTabBar {...props} />}>
      <Tab.Screen
        name="index"
        component={HomeScreen}
        options={{ title: 'Inicio' }}
      />
      <Tab.Screen
        name="users"
        component={ProfileScreen}
        options={{ title: 'Usuários' }}
      />
    </Tab.Navigator>
  )
}

const Stack = createNativeStackNavigator()

export function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Login"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Main" component={MyTabs} />
    </Stack.Navigator>
  )
}
