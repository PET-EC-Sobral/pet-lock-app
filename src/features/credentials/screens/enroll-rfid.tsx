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
  CreditCard,
} from 'lucide-react-native'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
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
  EnrollRfid: {
    userId: string
    userName: string
  }
}

export function EnrollRfidScreen() {
  const { colors, radius, shadows } = useAppTheme()
  const route = useRoute<RouteProp<RouteParams, 'EnrollRfid'>>()
  // biome-ignore lint/suspicious/noExplicitAny: standard react-navigation typings
  const navigation = useNavigation<NativeStackNavigationProp<any>>()

  const { userId, userName } = route.params

  const { connectionStatus, sendEnrollCommand, enrollStep, enrollProgress, enrollDetails } =
    useLockConnection()

  const [localStep, setLocalStep] = useState<
    'idle' | 'scanning' | 'success' | 'failed'
  >('idle')
  const [localProgress, setLocalProgress] = useState(0)
  const [statusMessage, setStatusMessage] = useState(
    'Aguardando início do cadastro...',
  )
  const [readRfidUid, setReadRfidUid] = useState<string | null>(null)
  const [isSimulated, setIsSimulated] = useState(false)

  // Sync with context BLE events if connected
  useEffect(() => {
    if (
      connectionStatus === 'connected' &&
      localStep === 'scanning' &&
      !isSimulated
    ) {
      setLocalProgress(enrollProgress)

      if (enrollStep === 'wait_card') {
        setStatusMessage('Leitor Ativo: Aproxime o cartão RFID da fechadura...')
      } else if (enrollStep === 'success') {
        setLocalStep('success')
        const match = enrollDetails?.match(/rfid_code:(\d+)/)
        if (match) {
          const decimalCode = Number(match[1])
          const hexCode = decimalCode.toString(16).toUpperCase().padStart(8, '0')
          setReadRfidUid(hexCode)
        } else {
          setReadRfidUid('E9D8C7B6')
        }
        setStatusMessage('Cartão RFID gravado na fechadura!')
      } else if (enrollStep === 'failed') {
        setLocalStep('failed')
        setStatusMessage(
          'O cadastro falhou. O tempo limite foi esgotado ou o cartão já existe.',
        )
      }
    }
  }, [enrollStep, enrollProgress, connectionStatus, localStep, isSimulated])

  const handleStartEnroll = async () => {
    if (connectionStatus === 'connected') {
      setIsSimulated(false)
      setLocalStep('scanning')
      setLocalProgress(0)
      setStatusMessage('Sinalizando fechadura por Bluetooth...')

      // Convert userId USR-001 -> 1
      const numericId = Number(userId.replace(/\D/g, '')) || 99
      await sendEnrollCommand(numericId, 'rfid', userName)
    } else {
      // Prompt user to connect or simulate
      setIsSimulated(true)
      setLocalStep('scanning')
      setLocalProgress(0)
      setStatusMessage('Simulando: Aproxime o cartão da fechadura...')

      let progress = 0
      const interval = setInterval(() => {
        progress += 20
        setLocalProgress(progress)
        if (progress === 40) {
          setStatusMessage('Simulando: Cartão detectado! Lendo UID...')
        }
        if (progress >= 100) {
          clearInterval(interval)
          setReadRfidUid('E9:D8:C7:B6')
          setLocalStep('success')
          setStatusMessage('Simulação concluída!')
        }
      }, 500)
    }
  }

  const handleSaveAndConfirm = async () => {
    try {
      const { error } = await supabase.from('rfid_credentials').insert({
        user_id: userId,
        rfid_uid: readRfidUid,
        status: 'active',
        sync_status: connectionStatus === 'connected' ? 'synced' : 'pending',
      })

      if (error) throw error

      Alert.alert('Sucesso', 'Cartão RFID vinculado ao usuário com sucesso!')
      navigation.goBack()
    } catch (err: any) {
      console.error('Error saving RFID credential:', err)
      Alert.alert('Erro', 'Não foi possível vincular o cartão RFID.')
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
              fontSize: 18,
            }}
          >
            Cadastro de Cartão RFID
          </Text>
          <Text
            style={{
              fontFamily: 'DMSans_400Regular',
              color: colors.mutedForeground,
              fontSize: 12,
              marginTop: 2,
            }}
          >
            Vincular identificador físico RFID
          </Text>
        </View>
      </View>

      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        {/* User Card Info */}
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.sm,
            padding: 16,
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
        </View>

        {/* Central Scan Area */}
        <View className="items-center justify-center py-8">
          {localStep === 'idle' && (
            <View className="items-center gap-4">
              <View
                style={{
                  width: 100,
                  height: 100,
                  borderRadius: 50,
                  backgroundColor: `${colors.primary}12`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CreditCard size={48} color={colors.primary} />
              </View>

              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 16,
                  textAlign: 'center',
                }}
              >
                Pronto para cadastrar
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
                Clique no botão abaixo para colocar a fechadura em modo de
                escuta física.
              </Text>
            </View>
          )}

          {localStep === 'scanning' && (
            <View className="items-center gap-6 w-full">
              <View className="relative items-center justify-center">
                <ActivityIndicator size={100} color={colors.primary} />
                <View style={{ position: 'absolute' }}>
                  <CreditCard size={32} color={colors.primary} />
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
            </View>
          )}

          {localStep === 'success' && (
            <View className="items-center gap-4">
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

              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 18,
                  textAlign: 'center',
                }}
              >
                Leitura Concluída!
              </Text>

              <View
                style={{
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: radius.sm,
                  paddingVertical: 12,
                  paddingHorizontal: 24,
                  alignItems: 'center',
                  marginTop: 8,
                }}
              >
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 11,
                  }}
                >
                  CÓDIGO UID DO CARTÃO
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
                  {readRfidUid}
                </Text>
              </View>
            </View>
          )}

          {localStep === 'failed' && (
            <View className="items-center gap-4">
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
                Erro no Cadastro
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

              <Button
                title="Tentar Novamente"
                variant="outline"
                style={{ marginTop: 12, height: 44, width: 160 }}
                onPress={handleStartEnroll}
              />
            </View>
          )}
        </View>

        {/* Bottom Actions based on BLE status */}
        <View style={{ gap: 12 }}>
          {connectionStatus !== 'connected' && localStep === 'idle' && (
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
                Fechadura não conectada. Você pode{' '}
                <Text
                  style={{
                    textDecorationLine: 'underline',
                    color: colors.warning,
                  }}
                  onPress={() => navigation.navigate('LockConnection')}
                >
                  ir para conexões
                </Text>{' '}
                ou simular offline.
              </Text>
            </View>
          )}

          {localStep === 'idle' && (
            <Button
              title={
                connectionStatus === 'connected'
                  ? 'Iniciar Gravação no ESP32'
                  : 'Simular Cadastro Offline'
              }
              onPress={handleStartEnroll}
            />
          )}

          {localStep === 'success' && (
            <Button
              title="Salvar e Vincular Credencial"
              onPress={handleSaveAndConfirm}
            />
          )}

          {localStep === 'scanning' && (
            <Button
              title="Cancelar Leitura"
              variant="outline"
              style={{ borderColor: colors.destructive }}
              textStyle={{ color: colors.destructive }}
              onPress={() => setLocalStep('idle')}
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  )
}
