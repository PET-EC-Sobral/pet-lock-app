import { PlatformPressable } from '@react-navigation/elements'
import { type ComponentProps, useEffect } from 'react'
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'

type TabBarButtonProps = Omit<
  ComponentProps<typeof PlatformPressable>,
  'children'
> & {
  icon: React.ReactNode
  label: React.ReactNode
  isFocused: boolean
  color: string
}

export function TabBarButton({
  icon,
  label,
  isFocused,
  color,
  ...rest
}: TabBarButtonProps) {
  const scale = useSharedValue(0)

  useEffect(() => {
    scale.value = withSpring(isFocused ? 1 : 0, {
      duration: 350,
    })
  }, [isFocused, scale])

  const animatedTextStyle = useAnimatedStyle(() => {
    const opacity = interpolate(scale.value, [0, 1], [1, 0])

    return {
      opacity,
    }
  })

  const animatedIconStyle = useAnimatedStyle(() => {
    const scaleValue = interpolate(scale.value, [0, 1], [1, 1.2])

    const top = interpolate(scale.value, [0, 1], [0, 9])

    return {
      transform: [{ scale: scaleValue }],
      top,
    }
  })

  return (
    <PlatformPressable
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        gap: 1,
        width: 96,
      }}
      {...rest}
    >
      <Animated.View style={animatedIconStyle}>{icon}</Animated.View>

      {typeof label === 'string' ? (
        <Animated.Text
          style={[
            { color, fontSize: 12, fontFamily: 'DMSans_500Medium' },
            animatedTextStyle,
          ]}
        >
          {label}
        </Animated.Text>
      ) : (
        label
      )}
    </PlatformPressable>
  )
}
