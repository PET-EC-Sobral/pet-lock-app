import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  AlertTriangle,
  ArrowLeft,
  Bluetooth,
  BluetoothSearching,
  CheckCircle2,
  Fingerprint,
  Info,
  Power,
  RefreshCw,
  Signal,
  Unlock,
  Wifi,
} from 'lucide-react-native'
import { useEffect } from 'react'
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/ui/button'
import { useAppTheme } from '@/theme/provider'
import {
  BLE_CONFIG,
  useLockConnection,
} from '../context/lock-connection-context'

export function LockConnectionScreen() {
  const { colors, radius, shadows } = useAppTheme()
  // biome-ignore lint/suspicious/noExplicitAny: standard navigation type
  const navigation = useNavigation<NativeStackNavigationProp<any>>()

  const {
    connectionStatus,
    connectedDevice,
    wifiStatus,
    fingerprintsCount,
    isScanning,
    scannedDevices,
    startScanning,
    connectDevice,
    disconnect,
    remoteOpen,
  } = useLockConnection()

  // Start scanning automatically if disconnected
  useEffect(() => {
    if (
      connectionStatus === 'disconnected' &&
      scannedDevices.length === 0 &&
      !isScanning
    ) {
      startScanning()
    }
  }, [connectionStatus, scannedDevices, isScanning, startScanning])

  const handleRemoteOpen = async () => {
    const success = await remoteOpen()
    if (success) {
      // Show short native alert or simulate lock unlock sound/vib
    }
  }

  const handleGoBack = () => {
    navigation.goBack()
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: 24,
          paddingVertical: 16,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <TouchableOpacity onPress={handleGoBack} style={{ marginRight: 16 }}>
          <ArrowLeft size={24} color={colors.foreground} />
        </TouchableOpacity>
        <View>
          <Text
            style={{
              fontFamily: 'DMSans_700Bold',
              color: colors.foreground,
              fontSize: 20,
            }}
          >
            Conexão da Fechadura
          </Text>
          <Text
            style={{
              fontFamily: 'DMSans_400Regular',
              color: colors.mutedForeground,
              fontSize: 12,
              marginTop: 2,
            }}
          >
            Gerenciar pareamento BLE local
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 24, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Connection Status Card */}
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.base,
            padding: 24,
            marginBottom: 24,
            ...shadows,
          }}
        >
          <Text
            style={{
              fontFamily: 'DMSans_400Regular',
              color: colors.mutedForeground,
              fontSize: 11,
              letterSpacing: 1.5,
              textTransform: 'uppercase',
            }}
          >
            Estado da Conexão
          </Text>

          <View className="flex-row items-center justify-between mt-4">
            <View className="flex-row items-center gap-3">
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor:
                    connectionStatus === 'connected'
                      ? `${colors.primary}15`
                      : connectionStatus === 'connecting' ||
                          connectionStatus === 'searching'
                        ? `${colors.warning}15`
                        : `${colors.muted}40`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {connectionStatus === 'connected' ? (
                  <Bluetooth size={24} color={colors.primary} />
                ) : connectionStatus === 'searching' ? (
                  <BluetoothSearching size={24} color={colors.warning} />
                ) : (
                  <Bluetooth size={24} color={colors.mutedForeground} />
                )}
              </View>

              <View>
                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color: colors.foreground,
                    fontSize: 16,
                  }}
                >
                  {connectionStatus === 'connected'
                    ? connectedDevice
                    : connectionStatus === 'searching'
                      ? 'Buscando fechaduras...'
                      : connectionStatus === 'connecting'
                        ? 'Conectando...'
                        : connectionStatus === 'error'
                          ? 'Falha na conexão'
                          : 'Desconectado'}
                </Text>

                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 13,
                    marginTop: 2,
                  }}
                >
                  {connectionStatus === 'connected'
                    ? 'Bluetooth pareado localmente'
                    : connectionStatus === 'searching'
                      ? 'Aguardando sinais BLE'
                      : connectionStatus === 'connecting'
                        ? 'Autenticando via GATT...'
                        : 'Aproxima-se do ESP32'}
                </Text>
              </View>
            </View>

            {connectionStatus === 'connected' && (
              <View
                style={{
                  backgroundColor: `${colors.primary}12`,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                }}
              >
                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color: colors.primary,
                    fontSize: 11,
                  }}
                >
                  PAREADO
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Warning Information Banner */}
        {connectionStatus !== 'connected' && (
          <View
            style={{
              backgroundColor: `${colors.warning}10`,
              borderColor: `${colors.warning}30`,
              borderWidth: 1,
              borderRadius: radius.sm,
              padding: 16,
              flexDirection: 'row',
              marginBottom: 24,
              gap: 12,
            }}
          >
            <Info size={20} color={colors.warning} style={{ marginTop: 2 }} />
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.foreground,
                fontSize: 13,
                lineHeight: 18,
                flex: 1,
              }}
            >
              <Text style={{ fontFamily: 'DMSans_700Bold' }}>Atenção:</Text>{' '}
              Operações físicas sensíveis como cadastro de cartões RFID ou
              digitais dependem obrigatoriamente de conexão Bluetooth local
              ativa.
            </Text>
          </View>
        )}

        {/* Dynamic Display based on connection state */}
        {connectionStatus === 'connected' ? (
          /* Connected State: Display controls & actions */
          <View style={{ gap: 20 }}>
            {/* Fechadura Specs (Synced from ESP32) */}
            <View
              style={{
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 20,
                gap: 16,
              }}
            >
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                  paddingBottom: 10,
                }}
              >
                Status e Telemetria
              </Text>

              {/* Wi-Fi specification */}
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Wifi
                    size={18}
                    color={
                      wifiStatus === 'connected'
                        ? colors.primary
                        : colors.mutedForeground
                    }
                  />
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: colors.foreground,
                      fontSize: 13,
                    }}
                  >
                    Wi-Fi da Fechadura
                  </Text>
                </View>
                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color:
                      wifiStatus === 'connected'
                        ? colors.primary
                        : colors.destructive,
                    fontSize: 13,
                  }}
                >
                  {wifiStatus === 'connected'
                    ? 'Conectado (Supabase Sync)'
                    : 'Desconectado'}
                </Text>
              </View>

              {/* Fingerprints registered on sensor */}
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Fingerprint size={18} color={colors.primary} />
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: colors.foreground,
                      fontSize: 13,
                    }}
                  >
                    Digitais Registradas
                  </Text>
                </View>
                <Text
                  style={{
                    fontFamily: 'JetBrainsMono',
                    color: colors.foreground,
                    fontSize: 13,
                  }}
                >
                  {fingerprintsCount} / 120 slots ocupados
                </Text>
              </View>

              {/* BLE Signal details */}
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Signal size={18} color={colors.primary} />
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: colors.foreground,
                      fontSize: 13,
                    }}
                  >
                    Intensidade de Sinal (RSSI)
                  </Text>
                </View>
                <Text
                  style={{
                    fontFamily: 'JetBrainsMono',
                    color: colors.foreground,
                    fontSize: 13,
                  }}
                >
                  -58 dBm (Excelente)
                </Text>
              </View>
            </View>

            {/* Lock Controls */}
            <View style={{ gap: 12 }}>
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 14,
                  marginTop: 8,
                }}
              >
                Ações Locais Seguras (BLE)
              </Text>

              {/* Remote open */}
              <Button
                title="Abertura Remota (Destrancar)"
                icon={<Unlock size={18} color={colors.primaryForeground} />}
                onPress={handleRemoteOpen}
              />

              {/* Sync data */}
              <Button
                title="Sincronizar Dados Locais"
                variant="outline"
                icon={<RefreshCw size={16} color={colors.foreground} />}
                onPress={() => {
                  Alert.alert(
                    'Sincronização',
                    'Sinalizando fechadura para forçar sincronização NTP e de dados com Supabase.',
                  )
                }}
              />

              {/* Setup mode info */}
              <View
                style={{
                  backgroundColor: `${colors.primary}05`,
                  borderColor: `${colors.primary}20`,
                  borderWidth: 1,
                  borderRadius: radius.sm,
                  padding: 16,
                  alignItems: 'center',
                }}
              >
                <CheckCircle2 size={24} color={colors.primary} />
                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color: colors.foreground,
                    fontSize: 13,
                    marginTop: 8,
                    textAlign: 'center',
                  }}
                >
                  Modo Cadastro Habilitado
                </Text>
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 12,
                    marginTop: 4,
                    textAlign: 'center',
                    lineHeight: 16,
                  }}
                >
                  Você pode prosseguir para a aba de "Usuários" para adicionar
                  RFID e Digitais fisicamente.
                </Text>
              </View>

              {/* Disconnect button */}
              <Button
                title="Desconectar da Fechadura"
                variant="outline"
                style={{
                  borderColor: colors.destructive,
                  backgroundColor: `${colors.destructive}10`,
                  marginTop: 20,
                }}
                textStyle={{ color: colors.destructive }}
                icon={<Power size={16} color={colors.destructive} />}
                onPress={disconnect}
              />
            </View>
          </View>
        ) : (
          /* Disconnected State: Display Scanning and discovered devices */
          <View style={{ flex: 1 }}>
            <View className="flex-row justify-between items-center mb-4">
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 14,
                }}
              >
                Dispositivos Descobertos
              </Text>
              {isScanning && (
                <ActivityIndicator size="small" color={colors.primary} />
              )}
            </View>

            {/* Discovered Device List */}
            {scannedDevices.length > 0 ? (
              <View style={{ gap: 12 }}>
                {scannedDevices.map((device) => (
                  <View
                    key={device.id}
                    style={{
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      borderWidth: 1,
                      borderRadius: radius.sm,
                      padding: 16,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View className="flex-row items-center gap-3">
                      <Bluetooth
                        size={20}
                        color={
                          device.name === BLE_CONFIG.deviceName
                            ? colors.primary
                            : colors.mutedForeground
                        }
                      />
                      <View>
                        <Text
                          style={{
                            fontFamily: 'DMSans_700Bold',
                            color: colors.foreground,
                            fontSize: 14,
                          }}
                        >
                          {device.name}
                        </Text>
                        <Text
                          style={{
                            fontFamily: 'JetBrainsMono',
                            color: colors.mutedForeground,
                            fontSize: 11,
                            marginTop: 2,
                          }}
                        >
                          {device.id}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row items-center gap-4">
                      <View className="flex-row items-center gap-1">
                        <Signal size={12} color={colors.mutedForeground} />
                        <Text
                          style={{
                            fontFamily: 'JetBrainsMono',
                            color: colors.mutedForeground,
                            fontSize: 11,
                          }}
                        >
                          {device.rssi} dBm
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={{
                          backgroundColor: colors.primary,
                          paddingHorizontal: 16,
                          paddingVertical: 8,
                          borderRadius: 12,
                        }}
                        onPress={() => connectDevice(device.id)}
                        disabled={connectionStatus === 'connecting'}
                      >
                        <Text
                          style={{
                            fontFamily: 'DMSans_700Bold',
                            color: colors.primaryForeground,
                            fontSize: 12,
                          }}
                        >
                          Conectar
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              /* Empty state scanned devices */
              <View
                style={{
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: radius.base,
                  padding: 32,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderStyle: 'dashed',
                  flex: 1,
                  maxHeight: 250,
                }}
              >
                {connectionStatus === 'searching' ? (
                  <>
                    <ActivityIndicator
                      size="large"
                      color={colors.primary}
                      className="mb-4"
                    />
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color: colors.foreground,
                        fontSize: 14,
                        textAlign: 'center',
                      }}
                    >
                      Procurando Fechaduras
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.mutedForeground,
                        fontSize: 12,
                        marginTop: 4,
                        textAlign: 'center',
                      }}
                    >
                      Buscando por publicidade do dispositivo "
                      {BLE_CONFIG.deviceName}"
                    </Text>
                  </>
                ) : (
                  <>
                    <AlertTriangle
                      size={36}
                      color={colors.mutedForeground}
                      className="mb-4"
                    />
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color: colors.foreground,
                        fontSize: 14,
                        textAlign: 'center',
                      }}
                    >
                      Nenhuma fechadura perto
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.mutedForeground,
                        fontSize: 12,
                        marginTop: 4,
                        textAlign: 'center',
                        lineHeight: 16,
                      }}
                    >
                      Certifique-se de que a fechadura está ligada e o Bluetooth
                      está ativo no seu celular.
                    </Text>

                    <Button
                      title="Procurar Novamente"
                      style={{ marginTop: 20, height: 44, width: 180 }}
                      onPress={startScanning}
                    />
                  </>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
