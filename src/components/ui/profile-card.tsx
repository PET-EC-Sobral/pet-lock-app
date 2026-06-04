import { Pressable, Text, View } from 'react-native'
import { useAppTheme } from '@/theme/provider'

export function ProfileCard() {
  const { colors, radius, spacing, shadows, getLetterSpacing, toggleTheme } =
    useAppTheme()

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        padding: spacing.base * 6,
      }}
    >
      <View
        style={{
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: radius.lg,
          padding: spacing.base * 4,
          ...shadows.md,
        }}
      >
        <Text
          style={{
            color: colors.cardForeground,
            fontSize: 20,
            letterSpacing: getLetterSpacing(20, 'tight'),
            marginBottom: spacing.base * 2,
          }}
        >
          Hello theme
        </Text>

        <Text
          style={{
            color: colors.mutedForeground,
            fontSize: 14,
            letterSpacing: getLetterSpacing(14, 'normal'),
            marginBottom: spacing.base * 4,
          }}
        >
          Using your converted shadcn tokens in React Native.
        </Text>

        <Pressable
          onPress={toggleTheme}
          style={{
            backgroundColor: colors.primary,
            borderRadius: radius.md,
            paddingVertical: spacing.base * 3,
            paddingHorizontal: spacing.base * 4,
            alignSelf: 'flex-start',
          }}
        >
          <Text style={{ color: colors.primaryForeground, fontSize: 14 }}>
            Toggle theme
          </Text>
        </Pressable>
      </View>
    </View>
  )
}
