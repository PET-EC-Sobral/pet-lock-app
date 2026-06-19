import {
  type RouteProp,
  useNavigation,
  useRoute,
} from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  AlertTriangle,
  ArrowLeft,
  Bluetooth,
  CheckCircle2,
  Fingerprint,
} from 'lucide-react-native'
import { useEffect, useState } from 'react'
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
import { supabase } from '@/services/supabase'
import { useAppTheme } from '@/theme/provider'
import { useLockConnection } from '../../locks/context/lock-connection-context'

type RouteParams = {
  EnrollFingerprint: {
    userId: string
    userName: string
  }
}

// Friendly names mapping from design.md line 630
const FINGERS = [
  { id: 4, name: 'Polegar Esquerdo' },
  { id: 3, name: 'Indicador Esquerdo' },
  { id: 2, name: 'Médio Esquerdo' },
  { id: 1, name: 'Anelar Esquerdo' },
  { id: 0, name: 'Mindinho Esquerdo' },
  { id: 5, name: 'Polegar Direito' },
  { id: 6, name: 'Indicador Direito' },
  { id: 7, name: 'Médio Direito' },
  { id: 8, name: 'Anelar Direito' },
  { id: 9, name: 'Mindinho Direito' },
]

export function EnrollFingerprintScreen() {
  const { colors, radius, shadows } = useAppTheme()
  const route = useRoute<RouteProp<RouteParams, 'EnrollFingerprint'>>()
  // biome-ignore lint/suspicious/noExplicitAny: navigation mapping typings
  const navigation = useNavigation<NativeStackNavigationProp<any>>()

  const { userId, userName } = route.params

  const { connectionStatus, sendEnrollCommand, enrollStep, enrollProgress, enrollDetails } =
    useLockConnection()

  const [selectedFingerId, setSelectedFingerId] = useState<number | null>(null)
  const [localStep, setLocalStep] = useState<
    'selection' | 'scanning' | 'success' | 'failed'
  >('selection')
  const [localProgress, setLocalProgress] = useState(0)
  const [statusMessage, setStatusMessage] = useState(
    'Aguardando início do cadastro...',
  )
  const [isSimulated, setIsSimulated] = useState(false)
  const [fingerprintSlot, setFingerprintSlot] = useState<number | null>(null)

  // Sync with context BLE events if connected
  useEffect(() => {
    if (
      connectionStatus === 'connected' &&
      localStep === 'scanning' &&
      !isSimulated
    ) {
      setLocalProgress(enrollProgress)

      if (enrollStep === 'place_finger_1') {
        setStatusMessage(
          'Sensor Ativo: Coloque o dedo no sensor (Leitura 1)...',
        )
      } else if (enrollStep === 'place_finger_2') {
        setStatusMessage(
          'Leitura 1 concluída. Remova e recoloque o dedo (Leitura 2)...',
        )
      } else if (enrollStep === 'success') {
        setLocalStep('success')
        const match = enrollDetails?.match(/fingerprint_index:(\d+)/)
        const slot = match ? Number(match[1]) : 8
        setFingerprintSlot(slot)
        setStatusMessage('Biometria gravada no ESP32 com sucesso!')
      } else if (enrollStep === 'failed') {
        setLocalStep('failed')
        setStatusMessage(
          'O cadastro falhou. Certifique-se de que o dedo foi posicionado corretamente e tente de novo.',
        )
      }
    }
  }, [enrollStep, enrollProgress, connectionStatus, localStep, isSimulated])

  const handleStartEnroll = async () => {
    if (selectedFingerId === null) return

    if (connectionStatus === 'connected') {
      setIsSimulated(false)
      setLocalStep('scanning')
      setLocalProgress(0)
      setStatusMessage('Enviando comando de inicialização...')

      const numericId = Number(userId.replace(/\D/g, '')) || 99
      await sendEnrollCommand(numericId, 'finger', userName, selectedFingerId)
    } else {
      // Simulation fallback
      setIsSimulated(true)
      setLocalStep('scanning')
      setLocalProgress(0)
      setStatusMessage('Simulando: Coloque o dedo no leitor...')

      let progress = 0
      const interval = setInterval(() => {
        progress += 25
        setLocalProgress(progress)
        if (progress === 25) {
          setStatusMessage('Simulando: Capturando primeira leitura (25%)...')
        }
        if (progress === 50) {
          setStatusMessage(
            'Simulando: Retire o dedo e coloque novamente (50%)...',
          )
        }
        if (progress === 75) {
          setStatusMessage('Simulando: Capturando segunda leitura (75%)...')
        }
        if (progress >= 100) {
          clearInterval(interval)
          setFingerprintSlot(7)
          setLocalStep('success')
          setStatusMessage('Simulação concluída!')
        }
      }, 700)
    }
  }

  const handleSaveAndConfirm = async () => {
    try {
      const { error } = await supabase.from('fingerprint_credentials').insert({
        user_id: userId,
        fingerprint_index: fingerprintSlot,
        fingerprint_name:
          selectedFingerId !== null
            ? getFingerName(selectedFingerId)
            : 'Digital',
        status: 'active',
        sync_status: connectionStatus === 'connected' ? 'synced' : 'pending',
      })

      if (error) throw error

      Alert.alert('Sucesso', 'Digital vinculada ao usuário com sucesso!')
      navigation.goBack()
    } catch (err: any) {
      console.error('Error saving fingerprint credential:', err)
      Alert.alert('Erro', 'Não foi possível vincular a digital.')
    }
  }

  const handleGoBack = () => {
    if (localStep === 'scanning') {
      setLocalStep('selection')
    } else {
      navigation.goBack()
    }
  }

  const getFingerName = (id: number) => {
    return FINGERS.find((f) => f.id === id)?.name || ''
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
              fontSize: 18,
            }}
          >
            Cadastro de Digital
          </Text>
          <Text
            style={{
              fontFamily: 'DMSans_400Regular',
              color: colors.mutedForeground,
              fontSize: 12,
              marginTop: 2,
            }}
          >
            Cadastrar nova credencial biométrica
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 24, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {/* User Card */}
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.sm,
            padding: 16,
            marginBottom: 20,
            ...shadows,
          }}
        >
          <Text
            style={{
              fontFamily: 'DMSans_400Regular',
              color: colors.mutedForeground,
              fontSize: 11,
              textTransform: 'uppercase',
            }}
          >
            Usuário Destinatário
          </Text>
          <Text
            style={{
              fontFamily: 'DMSans_700Bold',
              color: colors.foreground,
              fontSize: 16,
              marginTop: 4,
            }}
          >
            {userName}
          </Text>
          <Text
            style={{
              fontFamily: 'JetBrainsMono',
              color: colors.mutedForeground,
              fontSize: 12,
              marginTop: 2,
            }}
          >
            ID: {userId}
          </Text>

          {selectedFingerId !== null && (
            <View className="flex-row items-center gap-1.5 mt-3 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-full self-start">
              <Fingerprint size={12} color={colors.primary} />
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 11,
                }}
              >
                Mapeando: {getFingerName(selectedFingerId)}
              </Text>
            </View>
          )}
        </View>

        {/* Phase 1: Selection Grid */}
        {localStep === 'selection' && (
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.foreground,
                fontSize: 14,
                marginBottom: 12,
              }}
            >
              Selecione o dedo para mapear
            </Text>

            <View style={{ gap: 8, marginBottom: 24 }}>
              {FINGERS.map((finger) => {
                const isSelected = selectedFingerId === finger.id
                return (
                  <TouchableOpacity
                    key={finger.id}
                    onPress={() => setSelectedFingerId(finger.id)}
                    style={{
                      backgroundColor: isSelected
                        ? `${colors.primary}12`
                        : colors.card,
                      borderColor: isSelected ? colors.primary : colors.border,
                      borderWidth: 1.5,
                      borderRadius: radius.sm,
                      padding: 14,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View className="flex-row items-center gap-3">
                      <Fingerprint
                        size={20}
                        color={
                          isSelected ? colors.primary : colors.mutedForeground
                        }
                      />
                      <Text
                        style={{
                          fontFamily: isSelected
                            ? 'DMSans_700Bold'
                            : 'DMSans_500Medium',
                          color: colors.foreground,
                          fontSize: 13,
                        }}
                      >
                        {finger.name}
                      </Text>
                    </View>

                    <Text
                      style={{
                        fontFamily: 'JetBrainsMono',
                        color: colors.mutedForeground,
                        fontSize: 11,
                      }}
                    >
                      Índice: {finger.id}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            {connectionStatus !== 'connected' && (
              <View
                style={{
                  backgroundColor: `${colors.warning}10`,
                  borderColor: `${colors.warning}30`,
                  borderWidth: 1,
                  borderRadius: radius.sm,
                  padding: 14,
                  flexDirection: 'row',
                  gap: 10,
                  alignItems: 'center',
                  marginBottom: 16,
                }}
              >
                <Bluetooth size={18} color={colors.warning} />
                <Text
                  style={{
                    fontFamily: 'DMSans_500Medium',
                    color: colors.foreground,
                    fontSize: 12,
                    flex: 1,
                    lineHeight: 16,
                  }}
                >
                  Fechadura desconectada. Iniciando o cadastro, o aplicativo
                  executará uma simulação offline.
                </Text>
              </View>
            )}

            <Button
              title="Avançar para Leitor"
              disabled={selectedFingerId === null}
              onPress={handleStartEnroll}
            />
          </View>
        )}

        {/* Phase 2: Scanning & Progress */}
        {localStep === 'scanning' && (
          <View className="items-center justify-center py-12 w-full gap-8">
            <View className="relative items-center justify-center">
              <ActivityIndicator size={110} color={colors.primary} />
              <View style={{ position: 'absolute' }}>
                <Fingerprint size={36} color={colors.primary} />
              </View>
            </View>

            <View className="items-center gap-2 w-4/5">
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 15,
                  textAlign: 'center',
                }}
              >
                {statusMessage}
              </Text>

              {/* Progress bar */}
              <View
                style={{
                  width: '100%',
                  height: 6,
                  backgroundColor: colors.border,
                  borderRadius: 3,
                  overflow: 'hidden',
                  marginTop: 8,
                }}
              >
                <View
                  style={{
                    width: `${localProgress}%`,
                    height: '100%',
                    backgroundColor: colors.primary,
                    borderRadius: 3,
                  }}
                />
              </View>

              <Text
                style={{
                  fontFamily: 'JetBrainsMono',
                  color: colors.mutedForeground,
                  fontSize: 11,
                  marginTop: 4,
                }}
              >
                {localProgress}% Concluído
              </Text>
            </View>

            <Button
              title="Cancelar Leitura"
              variant="outline"
              style={{
                borderColor: colors.destructive,
                width: '100%',
                marginTop: 24,
              }}
              textStyle={{ color: colors.destructive }}
              onPress={() => setLocalStep('selection')}
            />
          </View>
        )}

        {/* Phase 3: Success Screen */}
        {localStep === 'success' && (
          <View className="items-center justify-center py-8 gap-6 w-full">
            <View
              style={{
                width: 90,
                height: 90,
                borderRadius: 45,
                backgroundColor: `${colors.primary}15`,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CheckCircle2 size={44} color={colors.primary} />
            </View>

            <View className="items-center gap-2">
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 18,
                  textAlign: 'center',
                }}
              >
                Digital Vinculada!
              </Text>

              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 13,
                  textAlign: 'center',
                  paddingHorizontal: 24,
                  lineHeight: 18,
                }}
              >
                A biometria do dedo{' '}
                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color: colors.foreground,
                  }}
                >
                  {selectedFingerId !== null
                    ? getFingerName(selectedFingerId)
                    : ''}
                </Text>{' '}
                foi gravada no slot correspondente da fechadura eletrônica.
              </Text>
            </View>

            <View
              style={{
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                paddingVertical: 12,
                paddingHorizontal: 24,
                alignItems: 'center',
                width: '100%',
              }}
            >
              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 11,
                }}
              >
                SLOT FÍSICO DO SENSOR ESP32
              </Text>
              <Text
                style={{
                  fontFamily: 'JetBrainsMono',
                  color: colors.foreground,
                  fontSize: 16,
                  fontWeight: 'bold',
                  marginTop: 4,
                }}
              >
                Slot #{fingerprintSlot}
              </Text>
            </View>

            <Button
              title="Salvar e Concluir"
              onPress={handleSaveAndConfirm}
              style={{ width: '100%', marginTop: 16 }}
            />
          </View>
        )}

        {/* Phase 4: Failure Screen */}
        {localStep === 'failed' && (
          <View className="items-center justify-center py-8 gap-4 w-full">
            <View
              style={{
                width: 90,
                height: 90,
                borderRadius: 45,
                backgroundColor: `${colors.destructive}15`,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AlertTriangle size={44} color={colors.destructive} />
            </View>

            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.foreground,
                fontSize: 18,
                textAlign: 'center',
              }}
            >
              Erro no Leitor
            </Text>

            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.mutedForeground,
                fontSize: 13,
                textAlign: 'center',
                paddingHorizontal: 24,
                lineHeight: 18,
              }}
            >
              {statusMessage}
            </Text>

            <View className="flex-row gap-3 w-full mt-6">
              <Button
                title="Alterar Dedo"
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => setLocalStep('selection')}
              />
              <Button
                title="Tentar Novamente"
                style={{ flex: 1.5 }}
                onPress={handleStartEnroll}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
