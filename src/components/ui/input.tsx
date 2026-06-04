import { Eye, EyeOff } from 'lucide-react-native'
import type React from 'react'
import { useState } from 'react'
import {
  type NativeSyntheticEvent,
  Pressable,
  type StyleProp,
  type TargetedEvent,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native'
import { useAppTheme } from '@/theme/provider'

interface InputProps extends TextInputProps {
  label?: string
  labelRight?: React.ReactNode
  icon?: React.ComponentType<{
    size: number
    color: string
    className?: string
  }>
  error?: string
  containerStyle?: StyleProp<ViewStyle>
  rightElement?: React.ReactNode
}

export function Input({
  label,
  labelRight,
  icon: Icon,
  error,
  containerStyle,
  rightElement,
  secureTextEntry,
  onFocus,
  onBlur,
  style,
  ...props
}: InputProps) {
  const { colors } = useAppTheme()
  const [isFocused, setIsFocused] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const isPassword = secureTextEntry !== undefined

  const handleFocus = (e: NativeSyntheticEvent<TargetedEvent>) => {
    setIsFocused(true)
    if (onFocus) onFocus(e)
  }

  const handleBlur = (e: NativeSyntheticEvent<TargetedEvent>) => {
    setIsFocused(false)
    if (onBlur) onBlur(e)
  }

  return (
    <View style={containerStyle}>
      {(label || labelRight) && (
        <View className="flex-row justify-between items-center mb-2">
          {label ? (
            <Text
              style={{
                fontFamily: 'DMSans_500Medium',
                color: colors.foreground,
              }}
              className="text-sm"
            >
              {label}
            </Text>
          ) : (
            <View />
          )}
          {labelRight}
        </View>
      )}

      <View
        style={{
          borderColor: isFocused ? colors.primary : colors.border,
          backgroundColor: isFocused ? colors.background : `${colors.muted}40`,
        }}
        className="flex-row items-center border rounded-2xl px-4 h-14"
      >
        {Icon && (
          <Icon
            size={20}
            color={isFocused ? colors.primary : colors.mutedForeground}
            className="mr-3"
          />
        )}

        <TextInput
          placeholderTextColor={colors.mutedForeground}
          secureTextEntry={isPassword ? !showPassword : false}
          onFocus={handleFocus}
          onBlur={handleBlur}
          style={[
            {
              flex: 1,
              color: colors.foreground,
              fontFamily: 'DMSans_400Regular',
              fontSize: 15,
              height: '100%',
            },
            style,
          ]}
          {...props}
        />

        {isPassword && (
          <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
            {showPassword ? (
              <EyeOff size={20} color={colors.mutedForeground} />
            ) : (
              <Eye size={20} color={colors.mutedForeground} />
            )}
          </Pressable>
        )}

        {!isPassword && rightElement}
      </View>

      {error && (
        <Text
          style={{
            color: colors.destructive,
            fontFamily: 'DMSans_400Regular',
          }}
          className="text-xs mt-1"
        >
          {error}
        </Text>
      )}
    </View>
  )
}
