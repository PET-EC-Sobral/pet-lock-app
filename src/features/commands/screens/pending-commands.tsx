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
import { useCallback, useEffect, useState } from 'react'
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '@/services/supabase'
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

export function PendingCommandsScreen() {
  const { colors, radius, shadows } = useAppTheme()
  // biome-ignore lint/suspicious/noExplicitAny: standard navigation prop
  const navigation = useNavigation<NativeStackNavigationProp<any>>()
  const [commands, setCommands] = useState<PendingCommand[]>([])
  const [_isLoading, setIsLoading] = useState(false)

  const handleGoBack = () => {
    navigation.goBack()
  }

  const fetchCommands = useCallback(async () => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from('pending_commands')
        .select(`
          id,
          type,
          status,
          details,
          error_details,
          created_at,
          target_user_id,
          lock_users ( name )
        `)
        .order('created_at', { ascending: false })

      if (error) throw error

      if (data) {
        const mapped = data.map((cmd: any) => ({
          id: cmd.id,
          type: cmd.type,
          targetName: cmd.lock_users?.name || 'Módulo ESP32',
          targetId: cmd.target_user_id || 'SYSTEM',
          status: cmd.status,
          createdAt: cmd.created_at
            ? new Date(cmd.created_at).toLocaleString('pt-BR')
            : 'N/A',
          details: cmd.details || '',
          errorDetails: cmd.error_details || undefined,
        }))
        setCommands(mapped)
      }
    } catch (err: any) {
      console.error('Error fetching commands:', err)
      Alert.alert('Erro', 'Não foi possível carregar a fila de comandos.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCommands()
  }, [fetchCommands])

  // Count stats
  const pendingCount = commands.filter((c) => c.status === 'pending').length
  const sentCount = commands.filter((c) => c.status === 'sent').length
  const failedCount = commands.filter((c) => c.status === 'failed').length

  const handleResend = async (id: string) => {
    try {
      const { error } = await supabase
        .from('pending_commands')
        .update({ status: 'pending', error_details: null })
        .eq('id', id)

      if (error) throw error

      Alert.alert(
        'Comando Reenviado',
        'O comando foi movido de volta para a fila de envio.',
      )
      fetchCommands()
    } catch (err: any) {
      console.error('Error resending command:', err)
      Alert.alert('Erro', 'Não foi possível reenviar o comando.')
    }
  }

  const handleCancel = async (id: string) => {
    Alert.alert(
      'Cancelar Comando',
      'Tem certeza de que deseja remover este comando da fila? Ele não será aplicado à fechadura.',
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Cancelar Comando',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('pending_commands')
                .delete()
                .eq('id', id)

              if (error) throw error

              fetchCommands()
            } catch (err: any) {
              console.error('Error cancelling command:', err)
              Alert.alert('Erro', 'Não foi possível cancelar o comando.')
            }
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
