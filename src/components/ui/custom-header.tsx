import { Bluetooth, BluetoothConnected } from 'lucide-react-native'
import { useState } from 'react'
import { Alert, Text, TouchableOpacity, View } from 'react-native'
import { useAppTheme } from '@/theme/provider'
import { Logo } from './logo'

export function CustomHeader() {
  const { colors, radius } = useAppTheme()
  const [isConnected, setIsConnected] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)

  const handleConnectionToggle = () => {
    if (isConnected) {
      Alert.alert(
        'Desconectar Fechadura',
        'Deseja desconectar da fechadura eletrônica?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Desconectar',
            style: 'destructive',
            onPress: () => {
              setIsConnected(false)
            },
          },
        ],
      )
    } else {
      setIsConnecting(true)
      // Simulate BLE connection process
      setTimeout(() => {
        setIsConnecting(false)
        setIsConnected(true)
        Alert.alert('Sucesso', 'Conectado à fechadura ESP32-Lock com sucesso!')
      }, 1500)
    }
  }

  return (
    <View
      style={{
        height: 64,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      {/* Logo on the left */}
      <View className="flex-row items-center">
        <Logo width={120} height={120 * (137 / 427)} />
      </View>

      {/* Connection button on the right */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={handleConnectionToggle}
        disabled={isConnecting}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth: 1,
          borderColor: isConnected ? colors.primary : colors.border,
          backgroundColor: isConnected
            ? `${colors.primary}08`
            : `${colors.muted}40`,
          borderRadius: radius.xl,
          paddingHorizontal: 12,
          paddingVertical: 6,
        }}
      >
        {isConnecting ? (
          <>
            <Bluetooth
              size={14}
              color={colors.mutedForeground}
              className="mr-1.5 animate-pulse"
            />
            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.mutedForeground,
                fontSize: 12,
              }}
            >
              Conectando...
            </Text>
          </>
        ) : isConnected ? (
          <>
            <BluetoothConnected
              size={14}
              color={colors.primary}
              className="mr-1.5"
            />
            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.primary,
                fontSize: 12,
              }}
            >
              ESP32-Lock
            </Text>
          </>
        ) : (
          <>
            <Bluetooth
              size={14}
              color={colors.mutedForeground}
              className="mr-1.5"
            />
            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.mutedForeground,
                fontSize: 12,
              }}
            >
              Conectar
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  )
}
