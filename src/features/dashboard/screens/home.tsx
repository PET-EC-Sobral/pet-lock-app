import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CustomHeader } from '@/components/ui/custom-header'
import { useAppTheme } from '@/theme/provider'

export function HomeScreen() {
  const { colors } = useAppTheme()

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <CustomHeader />
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text className="text-red-500 font-bold text-2xl">Home!</Text>
      </View>
    </SafeAreaView>
  )
}
