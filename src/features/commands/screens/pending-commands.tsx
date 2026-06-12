import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Database,
  Info,
  Lock,
  RefreshCw,
  Trash2,
  UserX,
  WifiOff,
} from 'lucide-react-native'
import { useState } from 'react'
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAppTheme } from '@/theme/provider'

export type CommandType =
  | 'revoke_rfid'
  | 'revoke_finger'
  | 'block_user'
  | 'sync_credentials'
  | 'clear_local_data'

export type CommandStatus =
  | 'pending'
  | 'sent'
  | 'applied'
  | 'failed'
  | 'expired'

export interface PendingCommand {
  id: string
  type: CommandType
  targetName: string
  targetId: string
  status: CommandStatus
  createdAt: string
  details: string
  errorDetails?: string
}

const INITIAL_COMMANDS: PendingCommand[] = [
  {
    id: 'CMD-104',
    type: 'revoke_rfid',
    targetName: 'Carla Costa',
    targetId: 'USR-003',
    status: 'pending',
    createdAt: 'Hoje, 14:10',
    details: 'Revogar cartão RFID UID: E5:F6:G7:H8',
  },
  {
    id: 'CMD-103',
    type: 'block_user',
    targetName: 'Bruno Souza',
    targetId: 'USR-002',
    status: 'sent',
    createdAt: 'Hoje, 11:20',
    details: 'Bloquear acesso do usuário no banco local da fechadura',
  },
  {
    id: 'CMD-102',
    type: 'clear_local_data',
    targetName: 'Módulo ESP32',
    targetId: 'WIPE-LOCAL',
    status: 'failed',
    createdAt: 'Ontem, 18:30',
    details: 'Limpar cache de logs locais offline',
    errorDetails: 'Fechadura indisponível / Timeout na resposta BLE',
  },
  {
    id: 'CMD-101',
    type: 'revoke_finger',
    targetName: 'Ana Silva',
    targetId: 'USR-001',
    status: 'applied',
    createdAt: 'Ontem, 09:15',
    details: 'Revogar digital index #5 (Polegar Direito)',
  },
  {
    id: 'CMD-100',
    type: 'sync_credentials',
    targetName: 'Banco de Dados',
    targetId: 'SYNC-ALL',
    status: 'expired',
    createdAt: '08 Jun, 08:00',
    details: 'Sincronização forçada de credenciais offline',
  },
]

export function PendingCommandsScreen() {
  const { colors, radius, shadows } = useAppTheme()
  // biome-ignore lint/suspicious/noExplicitAny: standard navigation prop
  const navigation = useNavigation<NativeStackNavigationProp<any>>()
  const [commands, setCommands] = useState<PendingCommand[]>(INITIAL_COMMANDS)

  const handleGoBack = () => {
    navigation.goBack()
  }

  // Count stats
  const pendingCount = commands.filter((c) => c.status === 'pending').length
  const sentCount = commands.filter((c) => c.status === 'sent').length
  const failedCount = commands.filter((c) => c.status === 'failed').length

  const handleResend = (id: string) => {
    setCommands((prev) =>
      prev.map((cmd) =>
        cmd.id === id
          ? { ...cmd, status: 'sent', errorDetails: undefined }
          : cmd,
      ),
    )
    Alert.alert(
      'Comando Reenviado',
      'O comando foi movido de volta para a fila de envio.',
    )
  }

  const handleCancel = (id: string) => {
    Alert.alert(
      'Cancelar Comando',
      'Tem certeza de que deseja remover este comando da fila? Ele não será aplicado à fechadura.',
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Cancelar Comando',
          style: 'destructive',
          onPress: () => {
            setCommands((prev) => prev.filter((cmd) => cmd.id !== id))
          },
        },
      ],
    )
  }

  const handleInspect = (cmd: PendingCommand) => {
    Alert.alert(
      `Comando ${cmd.id}`,
      `Tipo: ${getCommandLabel(cmd.type)}\nDestino: ${cmd.targetName}\nCriado: ${cmd.createdAt}\n\nDetalhes: ${cmd.details}${
        cmd.errorDetails ? `\n\nErro: ${cmd.errorDetails}` : ''
      }`,
      [{ text: 'Fechar' }],
    )
  }

  const getCommandLabel = (type: CommandType) => {
    switch (type) {
      case 'revoke_rfid':
        return 'Revogar RFID'
      case 'revoke_finger':
        return 'Revogar Digital'
      case 'block_user':
        return 'Bloquear Usuário'
      case 'sync_credentials':
        return 'Sincronizar Credenciais'
      case 'clear_local_data':
        return 'Limpar Cache Local'
    }
  }

  const getCommandIcon = (type: CommandType, color: string) => {
    switch (type) {
      case 'revoke_rfid':
      case 'revoke_finger':
        return <UserX size={20} color={color} />
      case 'block_user':
        return <Lock size={20} color={color} />
      case 'sync_credentials':
        return <RefreshCw size={20} color={color} />
      case 'clear_local_data':
        return <Database size={20} color={color} />
    }
  }

  const getStatusDetails = (status: CommandStatus) => {
    switch (status) {
      case 'pending':
        return {
          label: 'PENDENTE',
          color: colors.warning,
          bg: `${colors.warning}15`,
        }
      case 'sent':
        return { label: 'ENVIADO', color: '#3b82f6', bg: '#3b82f615' } // Blue
      case 'applied':
        return {
          label: 'APLICADO',
          color: colors.primary,
          bg: `${colors.primary}15`,
        }
      case 'failed':
        return {
          label: 'FALHOU',
          color: colors.destructive,
          bg: `${colors.destructive}15`,
        }
      case 'expired':
        return {
          label: 'EXPIRADO',
          color: colors.mutedForeground,
          bg: `${colors.muted}40`,
        }
    }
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
            Fila de Comandos
          </Text>
          <Text
            style={{
              fontFamily: 'DMSans_400Regular',
              color: colors.mutedForeground,
              fontSize: 12,
              marginTop: 2,
            }}
          >
            Ações remotas aguardando a fechadura
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 24, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Queue Stats Row */}
        <View className="flex-row gap-3 mb-6">
          {/* Pending pill */}
          <View
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: radius.sm,
              padding: 12,
              alignItems: 'center',
            }}
          >
            <Clock size={16} color={colors.warning} />
            <Text
              style={{
                fontFamily: 'Clash Display',
                fontWeight: 700,
                fontSize: 18,
                color: colors.foreground,
                marginTop: 4,
              }}
            >
              {pendingCount}
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_500Medium',
                color: colors.mutedForeground,
                fontSize: 10,
                marginTop: 2,
              }}
            >
              PENDENTES
            </Text>
          </View>

          {/* Sent pill */}
          <View
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: radius.sm,
              padding: 12,
              alignItems: 'center',
            }}
          >
            <RefreshCw size={16} color="#3b82f6" />
            <Text
              style={{
                fontFamily: 'Clash Display',
                fontWeight: 700,
                fontSize: 18,
                color: colors.foreground,
                marginTop: 4,
              }}
            >
              {sentCount}
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_500Medium',
                color: colors.mutedForeground,
                fontSize: 10,
                marginTop: 2,
              }}
            >
              ENVIADOS
            </Text>
          </View>

          {/* Failed pill */}
          <View
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: radius.sm,
              padding: 12,
              alignItems: 'center',
            }}
          >
            <AlertCircle size={16} color={colors.destructive} />
            <Text
              style={{
                fontFamily: 'Clash Display',
                fontWeight: 700,
                fontSize: 18,
                color: colors.foreground,
                marginTop: 4,
              }}
            >
              {failedCount}
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_500Medium',
                color: colors.mutedForeground,
                fontSize: 10,
                marginTop: 2,
              }}
            >
              FALHADOS
            </Text>
          </View>
        </View>

        {/* Offline Banner alert if commands exist */}
        {pendingCount > 0 && (
          <View
            style={{
              backgroundColor: `${colors.warning}08`,
              borderColor: `${colors.warning}20`,
              borderWidth: 1,
              borderRadius: radius.sm,
              padding: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              marginBottom: 20,
            }}
          >
            <WifiOff size={18} color={colors.warning} />
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.foreground,
                fontSize: 12,
                flex: 1,
                lineHeight: 16,
              }}
            >
              Comandos pendentes serão enviados e aplicados assim que a
              fechadura se reconectar à nuvem ou via BLE.
            </Text>
          </View>
        )}

        {/* Commands List */}
        <Text
          style={{
            fontFamily: 'DMSans_700Bold',
            color: colors.foreground,
            fontSize: 14,
            marginBottom: 12,
          }}
        >
          Fila de Ações
        </Text>

        {commands.length > 0 ? (
          <View style={{ gap: 14 }}>
            {commands.map((cmd) => {
              const status = getStatusDetails(cmd.status)
              return (
                <View
                  key={cmd.id}
                  style={{
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderRadius: radius.sm,
                    padding: 16,
                    ...shadows,
                  }}
                >
                  {/* Top card metadata */}
                  <View className="flex-row justify-between items-center mb-3">
                    <View className="flex-row items-center gap-2">
                      {getCommandIcon(cmd.type, status.color)}
                      <Text
                        style={{
                          fontFamily: 'DMSans_700Bold',
                          color: colors.foreground,
                          fontSize: 14,
                        }}
                      >
                        {getCommandLabel(cmd.type)}
                      </Text>
                    </View>

                    <View
                      style={{
                        backgroundColor: status.bg,
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 8,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: 'DMSans_700Bold',
                          color: status.color,
                          fontSize: 9,
                        }}
                      >
                        {status.label}
                      </Text>
                    </View>
                  </View>

                  {/* Body description */}
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.foreground,
                      fontSize: 13,
                      lineHeight: 18,
                    }}
                  >
                    {cmd.details}
                  </Text>

                  {cmd.errorDetails && (
                    <Text
                      style={{
                        fontFamily: 'DMSans_500Medium',
                        color: colors.destructive,
                        fontSize: 11,
                        marginTop: 4,
                      }}
                    >
                      Erro: {cmd.errorDetails}
                    </Text>
                  )}

                  <View className="flex-row justify-between items-center mt-4 border-t border-slate-100 dark:border-slate-800 pt-3">
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.mutedForeground,
                        fontSize: 11,
                      }}
                    >
                      Destino: {cmd.targetName} ({cmd.id}) • {cmd.createdAt}
                    </Text>

                    <View className="flex-row gap-2">
                      <TouchableOpacity
                        onPress={() => handleInspect(cmd)}
                        className="bg-slate-100 dark:bg-slate-800 p-2 rounded-lg"
                      >
                        <Info size={14} color={colors.foreground} />
                      </TouchableOpacity>

                      {(cmd.status === 'failed' ||
                        cmd.status === 'expired' ||
                        cmd.status === 'pending') && (
                        <TouchableOpacity
                          onPress={() => handleResend(cmd.id)}
                          className="bg-slate-100 dark:bg-slate-800 p-2 rounded-lg"
                        >
                          <RefreshCw size={14} color={colors.primary} />
                        </TouchableOpacity>
                      )}

                      {(cmd.status === 'pending' || cmd.status === 'sent') && (
                        <TouchableOpacity
                          onPress={() => handleCancel(cmd.id)}
                          className="bg-red-50 dark:bg-red-950/20 p-2 rounded-lg"
                        >
                          <Trash2 size={14} color={colors.destructive} />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>
              )
            })}
          </View>
        ) : (
          /* Empty Fila */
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
            <CheckCircle2 size={36} color={colors.primary} className="mb-4" />
            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.foreground,
                fontSize: 14,
              }}
            >
              Fila Vazia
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
              Não há comandos pendentes no momento. Todas as ações foram
              aplicadas pela fechadura.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
