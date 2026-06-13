import {
  Check,
  CreditCard,
  Fingerprint,
  RefreshCw,
  X,
} from 'lucide-react-native'
import { useEffect, useState } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLockConnection } from '@/features/locks/context/lock-connection-context'
import { useAppTheme } from '@/theme/provider'
import { CREDENTIAL_OPTIONS } from '../constants'

interface CreateUserModalProps {
  visible: boolean
  onClose: () => void
  onSave: (data: {
    name: string
    email?: string
    credentials: ('rfid' | 'digital')[]
    rfidUid?: string
    fingerprintIndex?: number
    fingerprintName?: string
  }) => void
}

export function CreateUserModal({
  visible,
  onClose,
  onSave,
}: CreateUserModalProps) {
  const { colors, radius } = useAppTheme()

  // Wizard state
  const [wizardStep, setWizardStep] = useState(1)
  const [newUserName, setNewUserName] = useState('')
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserCredChoice, setNewUserCredChoice] = useState<
    'rfid' | 'digital' | 'both'
  >('both')
  const [bleProgress, setBleProgress] = useState(0)
  const [bleStatus, setBleStatus] = useState('')
  const [registeredRfid, setRegisteredRfid] = useState<string | null>(null)
  const [registeredFinger, setRegisteredFinger] = useState<{
    index: number
    name: string
  } | null>(null)

  const { connectionStatus, sendEnrollCommand, enrollStep, enrollProgress } =
    useLockConnection()

  // Reset state when modal is opened
  useEffect(() => {
    if (visible) {
      setWizardStep(1)
      setNewUserName('')
      setNewUserEmail('')
      setNewUserCredChoice('both')
      setBleProgress(0)
      setBleStatus('')
      setRegisteredRfid(null)
      setRegisteredFinger(null)
    }
  }, [visible])

  // Sync with physical BLE enrollment events from ESP32
  useEffect(() => {
    if (connectionStatus === 'connected' && wizardStep === 3) {
      setBleProgress(enrollProgress)

      if (enrollStep === 'place_finger_1') {
        setBleStatus('Sensor Ativo: Coloque o dedo no sensor (Leitura 1)...')
      } else if (enrollStep === 'place_finger_2') {
        setBleStatus(
          'Leitura 1 concluída. Remova e recoloque o dedo (Leitura 2)...',
        )
      } else if (enrollStep === 'wait_card') {
        setBleStatus('Leitor Ativo: Aproxime o cartão RFID da fechadura...')
      } else if (enrollStep === 'success') {
        setBleStatus('Credenciais gravadas via BLE com sucesso!')

        if (newUserCredChoice === 'rfid') {
          setRegisteredRfid('E9:D8:C7:B6')
        } else if (newUserCredChoice === 'digital') {
          setRegisteredFinger({ index: 8, name: 'Indicador Direito' })
        } else {
          setRegisteredRfid('D1:A2:B3:C4')
          setRegisteredFinger({ index: 5, name: 'Polegar Direito' })
        }

        const timer = setTimeout(() => {
          setWizardStep(4)
        }, 1200)
        return () => clearTimeout(timer)
      }
    }
  }, [
    enrollStep,
    enrollProgress,
    connectionStatus,
    wizardStep,
    newUserCredChoice,
  ])

  const runBleSimulation = async () => {
    setWizardStep(3)
    setBleProgress(0)

    if (connectionStatus === 'connected') {
      setBleStatus('Estabelecendo canal BLE seguro...')
      await new Promise((resolve) => setTimeout(resolve, 800))

      if (newUserCredChoice === 'rfid') {
        await sendEnrollCommand(99, 'rfid', newUserName)
      } else if (newUserCredChoice === 'digital') {
        await sendEnrollCommand(99, 'finger', newUserName, 8)
      } else {
        // Sequenced enrollment
        setBleStatus('Etapa 1: Gravando RFID...')
        await sendEnrollCommand(99, 'rfid', newUserName)
        await new Promise((resolve) => setTimeout(resolve, 1000))
        setBleStatus('Etapa 2: Gravando Digital...')
        await sendEnrollCommand(99, 'finger', newUserName, 5)
      }
    } else {
      // Offline fallback simulation
      if (newUserCredChoice === 'rfid') {
        setBleStatus('Aguardando aproximação do cartão...')
        let progress = 0
        const interval = setInterval(() => {
          progress += 20
          setBleProgress(progress)
          if (progress === 40) {
            setBleStatus('Cartão detectado! Lendo UID...')
          }
          if (progress >= 100) {
            clearInterval(interval)
            setRegisteredRfid('E9:D8:C7:B6')
            setBleStatus('RFID lido com sucesso!')
            setTimeout(() => {
              setWizardStep(4) // Review screen
            }, 600)
          }
        }, 500)
      } else if (newUserCredChoice === 'digital') {
        setBleStatus('Posicione o dedo no sensor do ESP32...')
        let progress = 0
        const interval = setInterval(() => {
          progress += 25
          setBleProgress(progress)
          if (progress === 25)
            setBleStatus('Capturando primeira leitura (25%)...')
          if (progress === 50)
            setBleStatus('Retire o dedo e coloque novamente (50%)...')
          if (progress === 75)
            setBleStatus('Capturando segunda leitura (75%)...')
          if (progress >= 100) {
            clearInterval(interval)
            setRegisteredFinger({ index: 7, name: 'Médio Direito' })
            setBleStatus('Digital capturada com sucesso!')
            setTimeout(() => {
              setWizardStep(4) // Review screen
            }, 600)
          }
        }, 600)
      } else {
        // Both RFID and digital (sequenced simulation)
        setBleStatus('Etapa 1: Aproxime o cartão RFID...')
        let progress = 0
        const interval = setInterval(() => {
          progress += 10
          setBleProgress(progress * 2) // scale appropriately
          if (progress === 30) {
            setBleStatus('Cartão RFID detectado!')
            setRegisteredRfid('D1:A2:B3:C4')
          }
          if (progress === 50) {
            setBleStatus('Etapa 2: Insira a digital no sensor...')
          }
          if (progress === 80) {
            setBleStatus('Capturando digital (80%)...')
          }
          if (progress >= 100) {
            clearInterval(interval)
            setRegisteredFinger({ index: 5, name: 'Polegar Direito' })
            setBleStatus('Todas as credenciais gravadas via BLE!')
            setTimeout(() => {
              setWizardStep(4)
            }, 600)
          }
        }, 400)
      }
    }
  }

  const handleFinishCreate = () => {
    const credList: ('rfid' | 'digital')[] = []
    if (registeredRfid) credList.push('rfid')
    if (registeredFinger) credList.push('digital')

    onSave({
      name: newUserName,
      email: newUserEmail || undefined,
      credentials: credList,
      rfidUid: registeredRfid || undefined,
      fingerprintIndex: registeredFinger?.index,
      fingerprintName: registeredFinger?.name,
    })
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          {/* Header */}
          <View
            style={{
              paddingHorizontal: 24,
              paddingVertical: 16,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View>
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 18,
                }}
              >
                Novo Usuário
              </Text>
              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 12,
                  marginTop: 2,
                }}
              >
                Passo {wizardStep} de 5
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={24} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          {/* STEP 1: DADOS BÁSICOS */}
          {wizardStep === 1 && (
            <ScrollView
              contentContainerStyle={{ padding: 24, flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
            >
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 16,
                  marginBottom: 8,
                }}
              >
                Insira os dados básicos
              </Text>
              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 13,
                  marginBottom: 20,
                }}
              >
                O cadastro inicial necessita do nome e opcionalmente um e-mail
                de contato.
              </Text>

              <View style={{ gap: 16, marginBottom: 32 }}>
                <Input
                  label="Nome Completo"
                  value={newUserName}
                  onChangeText={setNewUserName}
                  placeholder="Nome completo do usuário"
                  autoCorrect={false}
                />

                <Input
                  label="E-mail (Opcional)"
                  value={newUserEmail}
                  onChangeText={setNewUserEmail}
                  placeholder="exemplo@empresa.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <Button
                title="Continuar"
                disabled={!newUserName.trim()}
                onPress={() => setWizardStep(2)}
              />
            </ScrollView>
          )}

          {/* STEP 2: ESCOLHA DE CREDENCIAIS */}
          {wizardStep === 2 && (
            <View
              style={{ padding: 24, flex: 1, justifyContent: 'space-between' }}
            >
              <View>
                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color: colors.foreground,
                    fontSize: 16,
                    marginBottom: 8,
                  }}
                >
                  Escolha o método de acesso
                </Text>
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 13,
                    marginBottom: 24,
                  }}
                >
                  Escolha como o usuário poderá abrir a fechadura eletrônica.
                </Text>

                {/* Options */}
                <View style={{ gap: 12 }}>
                  {CREDENTIAL_OPTIONS.map((item) => {
                    const isSel = newUserCredChoice === item.key
                    return (
                      <TouchableOpacity
                        key={item.key}
                        onPress={() => setNewUserCredChoice(item.key)}
                        style={{
                          borderColor: isSel ? colors.primary : colors.border,
                          borderWidth: 1.5,
                          borderRadius: radius.sm,
                          padding: 16,
                          backgroundColor: isSel
                            ? `${colors.primary}08`
                            : colors.card,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: 'DMSans_700Bold',
                            color: colors.foreground,
                            fontSize: 14,
                          }}
                        >
                          {item.label}
                        </Text>
                        <Text
                          style={{
                            fontFamily: 'DMSans_400Regular',
                            color: colors.mutedForeground,
                            fontSize: 12,
                            marginTop: 4,
                          }}
                        >
                          {item.desc}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </View>

              <View className="flex-row gap-3 mt-8">
                <Button
                  title="Voltar"
                  variant="outline"
                  style={{ flex: 1 }}
                  onPress={() => setWizardStep(1)}
                />
                <Button
                  title="Avançar para Cadastro BLE"
                  style={{ flex: 2 }}
                  onPress={runBleSimulation}
                />
              </View>
            </View>
          )}

          {/* STEP 3: CADASTRO BLE SIMULATOR */}
          {wizardStep === 3 && (
            <View
              style={{
                padding: 24,
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <View
                style={{
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: radius.sm,
                  padding: 32,
                  alignItems: 'center',
                  width: '100%',
                }}
              >
                <RefreshCw
                  size={48}
                  color={colors.primary}
                  className="animate-spin mb-6"
                />

                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color: colors.foreground,
                    fontSize: 18,
                    textAlign: 'center',
                    marginBottom: 8,
                  }}
                >
                  Gravando na Fechadura
                </Text>

                <Text
                  style={{
                    fontFamily: 'DMSans_500Medium',
                    color: colors.mutedForeground,
                    fontSize: 13,
                    textAlign: 'center',
                    marginBottom: 24,
                  }}
                >
                  {bleStatus}
                </Text>

                {/* Progress bar container */}
                <View
                  style={{
                    width: '100%',
                    height: 8,
                    backgroundColor: colors.border,
                    borderRadius: 4,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      width: `${bleProgress}%`,
                      height: '100%',
                      backgroundColor: colors.primary,
                    }}
                  />
                </View>

                <Text
                  style={{
                    fontFamily: 'JetBrainsMono',
                    color: colors.mutedForeground,
                    fontSize: 12,
                    marginTop: 8,
                  }}
                >
                  {bleProgress}% Concluído
                </Text>
              </View>
            </View>
          )}

          {/* STEP 4: REVISÃO */}
          {wizardStep === 4 && (
            <View
              style={{ padding: 24, flex: 1, justifyContent: 'space-between' }}
            >
              <View>
                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color: colors.foreground,
                    fontSize: 16,
                    marginBottom: 8,
                  }}
                >
                  Revisar e Confirmar
                </Text>
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 13,
                    marginBottom: 20,
                  }}
                >
                  Confirme se as informações coletadas estão corretas.
                </Text>

                <View
                  style={{
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderRadius: radius.sm,
                    padding: 16,
                    gap: 12,
                  }}
                >
                  <View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.mutedForeground,
                        fontSize: 11,
                      }}
                    >
                      NOME DO USUÁRIO
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color: colors.foreground,
                        fontSize: 15,
                        marginTop: 2,
                      }}
                    >
                      {newUserName}
                    </Text>
                  </View>

                  <View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.mutedForeground,
                        fontSize: 11,
                      }}
                    >
                      CONTATO
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'DMSans_500Medium',
                        color: colors.foreground,
                        fontSize: 13,
                        marginTop: 2,
                      }}
                    >
                      {newUserEmail || 'Nenhum e-mail informado'}
                    </Text>
                  </View>

                  <View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.mutedForeground,
                        fontSize: 11,
                      }}
                    >
                      VÍNCULOS CRIADOS
                    </Text>
                    <View className="flex-row gap-3 mt-1.5">
                      {registeredRfid && (
                        <View className="flex-row items-center bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-full">
                          <CreditCard
                            size={12}
                            color={colors.primary}
                            className="mr-1"
                          />
                          <Text
                            style={{
                              fontFamily: 'DMSans_500Medium',
                              color: colors.foreground,
                              fontSize: 11,
                            }}
                          >
                            RFID: {registeredRfid}
                          </Text>
                        </View>
                      )}
                      {registeredFinger && (
                        <View className="flex-row items-center bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-full">
                          <Fingerprint
                            size={12}
                            color={colors.primary}
                            className="mr-1"
                          />
                          <Text
                            style={{
                              fontFamily: 'DMSans_500Medium',
                              color: colors.foreground,
                              fontSize: 11,
                            }}
                          >
                            Bio: Index {registeredFinger.index}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.mutedForeground,
                        fontSize: 11,
                      }}
                    >
                      SINCRONIZAÇÃO
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'DMSans_500Medium',
                        color: colors.warning,
                        fontSize: 12,
                        marginTop: 2,
                      }}
                    >
                      Pendente (Aguardando salvar cadastro)
                    </Text>
                  </View>
                </View>
              </View>

              <Button
                title="Salvar e Sincronizar"
                onPress={() => setWizardStep(5)}
              />
            </View>
          )}

          {/* STEP 5: CONCLUSÃO */}
          {wizardStep === 5 && (
            <View
              style={{
                padding: 24,
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <View style={{ alignItems: 'center', gap: 16 }}>
                <View
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 36,
                    backgroundColor: `${colors.primary}15`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Check size={36} color={colors.primary} />
                </View>

                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color: colors.foreground,
                    fontSize: 22,
                    textAlign: 'center',
                  }}
                >
                  Usuário Criado!
                </Text>

                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 14,
                    textAlign: 'center',
                    paddingHorizontal: 24,
                  }}
                >
                  O usuário foi adicionado à fechadura eletrônica via BLE e a
                  fila de sincronização com a nuvem foi criada.
                </Text>

                <Button
                  title="Concluir"
                  style={{ width: 200, marginTop: 24 }}
                  onPress={handleFinishCreate}
                />
              </View>
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}
