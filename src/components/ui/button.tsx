import type React from 'react'
import {
  ActivityIndicator,
  type StyleProp,
  Text,
  type TextStyle,
  TouchableOpacity,
  type TouchableOpacityProps,
  View,
  type ViewStyle,
} from 'react-native'
import { useAppTheme } from '@/theme/provider'

interface ButtonProps extends TouchableOpacityProps {
  title: string
  variant?: 'primary' | 'outline'
  loading?: boolean
  icon?: React.ReactNode
  textStyle?: StyleProp<TextStyle>
}

export function Button({
  title,
  variant = 'primary',
  loading = false,
  icon,
  style,
  textStyle,
  disabled,
  activeOpacity,
  ...props
}: ButtonProps) {
  const { colors } = useAppTheme()

  const isPrimary = variant === 'primary'

  const buttonStyle: ViewStyle = isPrimary
    ? {
        backgroundColor: colors.primary,
        // shadowColor: colors.primary,
        // shadowOffset: { width: 0, height: 8 },
        // shadowOpacity: 0.2,
        // shadowRadius: 16,
        // elevation: 4,
      }
    : {
        borderColor: colors.border,
        borderWidth: 1,
        backgroundColor: `${colors.muted}15`,
      }

  const defaultTextStyle: TextStyle = isPrimary
    ? {
        fontFamily: 'DMSans_700Bold',
        color: colors.primaryForeground,
        fontSize: 16,
      }
    : {
        fontFamily: 'DMSans_500Medium',
        color: colors.foreground,
        fontSize: 14,
      }

  return (
    <TouchableOpacity
      activeOpacity={activeOpacity ?? (isPrimary ? 0.8 : 0.7)}
      disabled={disabled || loading}
      style={[
        {
          height: 56,
          borderRadius: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 16,
        },
        buttonStyle,
        disabled && { opacity: 0.5 },
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          color={isPrimary ? colors.primaryForeground : colors.foreground}
          size="small"
        />
      ) : (
        <View className="flex-row items-center justify-center gap-2">
          {icon}
          <Text style={[defaultTextStyle, textStyle]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  )
}
