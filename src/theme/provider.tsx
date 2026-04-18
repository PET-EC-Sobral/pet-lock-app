// src/theme/provider.tsx
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'
import { Appearance, useColorScheme } from 'react-native'
import { darkColors, lightColors } from './colors'
import {
  fonts,
  getLetterSpacing,
  radius,
  shadows,
  spacing,
  tracking,
} from './tokens'

type ThemePreference = 'light' | 'dark' | 'system'

type AppTheme = {
  preference: ThemePreference
  resolvedTheme: 'light' | 'dark'
  isDark: boolean
  colors: typeof lightColors | typeof darkColors
  fonts: typeof fonts
  radius: typeof radius
  spacing: typeof spacing
  tracking: typeof tracking
  shadows: typeof shadows.light | typeof shadows.dark
  getLetterSpacing: typeof getLetterSpacing
  setPreference: (value: ThemePreference) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<AppTheme | null>(null)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme()
  const [preference, setPreferenceState] = useState<ThemePreference>('system')

  const resolvedTheme: 'light' | 'dark' =
    preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference

  const isDark = resolvedTheme === 'dark'
  const colors = isDark ? darkColors : lightColors
  const currentShadows = isDark ? shadows.dark : shadows.light

  const setPreference = useCallback((value: ThemePreference) => {
    setPreferenceState(value)
    Appearance.setColorScheme(value === 'system' ? null : value)
  }, [])

  const toggleTheme = useCallback(() => {
    setPreference(isDark ? 'light' : 'dark')
  }, [isDark, setPreference])

  const value = useMemo(
    () => ({
      preference,
      resolvedTheme,
      isDark,
      colors,
      fonts,
      radius,
      spacing,
      tracking,
      shadows: currentShadows,
      getLetterSpacing,
      setPreference,
      toggleTheme,
    }),
    [
      preference,
      resolvedTheme,
      isDark,
      colors,
      currentShadows,
      setPreference,
      toggleTheme,
    ],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useAppTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useAppTheme must be used within ThemeProvider')
  return context
}
