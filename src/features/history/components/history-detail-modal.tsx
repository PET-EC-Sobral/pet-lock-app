import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Fingerprint,
  Info,
  RefreshCw,
  User,
  X,
} from 'lucide-react-native'
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { Button } from '@/components/ui/button'
import { useAppTheme } from '@/theme/provider'
import type { AccessLog } from '../types'

interface HistoryDetailModalProps {
  visible: boolean
  log: AccessLog | null
  onClose: () => void
  onViewUser?: (userId: string) => void
}

export function HistoryDetailModal({
  visible,
  log,
  onClose,
  onViewUser,
}: HistoryDetailModalProps) {
  const { colors, radius } = useAppTheme()

  if (!log) return null

  const isDenied = log.result === 'denied'
  const statusColor = isDenied ? colors.destructive : colors.primary
  const statusBg = isDenied ? `${colors.destructive}12` : `${colors.primary}12`
  const statusText = isDenied ? 'ACESSO NEGADO' : 'ACESSO AUTORIZADO'

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'flex-end',
        }}
      >
        <View
          style={{
            backgroundColor: colors.background,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            padding: 24,
            maxHeight: '85%',
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {/* Header */}
          <View className="flex-row justify-between items-center mb-6">
            <View className="flex-1">
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: statusColor,
                  fontSize: 13,
                  letterSpacing: 1,
                }}
              >
                {statusText}
              </Text>
              <Text
                style={{
                  fontFamily: 'JetBrainsMono',
                  color: colors.mutedForeground,
                  fontSize: 12,
                  marginTop: 2,
                }}
              >
                LOG ID: {log.id}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="p-1 rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <X size={20} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Event Header Banner */}
            <View
              style={{
                backgroundColor: statusBg,
                borderColor: statusColor,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 16,
                marginBottom: 16,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 20,
                  textAlign: 'center',
                }}
              >
                {log.userName}
              </Text>
              {log.userId && (
                <Text
                  style={{
                    fontFamily: 'JetBrainsMono',
                    color: colors.mutedForeground,
                    fontSize: 12,
                    marginTop: 4,
                  }}
                >
                  ID Usuário: {log.userId}
                </Text>
              )}
            </View>

            {/* Denial Reason (if denied) */}
            {isDenied && log.denialReason && (
              <View
                style={{
                  backgroundColor: `${colors.destructive}08`,
                  borderColor: colors.destructive,
                  borderWidth: 1,
                  borderRadius: radius.sm,
                  padding: 16,
                  marginBottom: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <Info size={20} color={colors.destructive} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: 'DMSans_700Bold',
                      color: colors.destructive,
                      fontSize: 13,
                    }}
                  >
                    Motivo da Negação
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.foreground,
                      fontSize: 13,
                      marginTop: 2,
                    }}
                  >
                    {log.denialReason}
                  </Text>
                </View>
              </View>
            )}

            {/* Audit Details Card */}
            <View
              style={{
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 16,
                marginBottom: 16,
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
                  paddingBottom: 8,
                }}
              >
                Dados Técnicos de Auditoria
              </Text>

              {/* Timestamp Row */}
              <View className="flex-row items-center">
                <Calendar
                  size={16}
                  color={colors.mutedForeground}
                  className="mr-3"
                />
                <View>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 11,
                    }}
                  >
                    Data e Hora
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'JetBrainsMono',
                      color: colors.foreground,
                      fontSize: 13,
                      marginTop: 1,
                    }}
                  >
                    {log.timestamp}
                  </Text>
                </View>
              </View>

              {/* Method Row */}
              <View className="flex-row items-center">
                {log.method === 'rfid' ? (
                  <CreditCard
                    size={16}
                    color={colors.mutedForeground}
                    className="mr-3"
                  />
                ) : (
                  <Fingerprint
                    size={16}
                    color={colors.mutedForeground}
                    className="mr-3"
                  />
                )}
                <View>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 11,
                    }}
                  >
                    Método de Entrada
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: colors.foreground,
                      fontSize: 13,
                      marginTop: 1,
                    }}
                  >
                    {log.method === 'rfid'
                      ? 'Cartão RFID'
                      : 'Biometria Digital'}
                  </Text>
                </View>
              </View>

              {/* Credential Detail Row */}
              <View className="flex-row items-center">
                <Clock
                  size={16}
                  color={colors.mutedForeground}
                  className="mr-3"
                />
                <View>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 11,
                    }}
                  >
                    Identificador / Sensor
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'JetBrainsMono',
                      color: colors.foreground,
                      fontSize: 13,
                      marginTop: 1,
                    }}
                  >
                    {log.credentialDetail}
                  </Text>
                </View>
              </View>

              {/* Sync Status Row */}
              <View className="flex-row items-center">
                {log.syncStatus === 'synced' ? (
                  <CheckCircle2
                    size={16}
                    color={colors.primary}
                    className="mr-3"
                  />
                ) : (
                  <RefreshCw
                    size={16}
                    color={colors.warning}
                    className="mr-3 animate-spin"
                  />
                )}
                <View>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 11,
                    }}
                  >
                    Sincronização com Nuvem
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color:
                        log.syncStatus === 'synced'
                          ? colors.primary
                          : colors.warning,
                      fontSize: 13,
                      marginTop: 1,
                    }}
                  >
                    {log.syncStatus === 'synced'
                      ? 'Sincronizado'
                      : 'Fila Pendente'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Action buttons */}
            <View style={{ gap: 10, marginTop: 8 }}>
              {log.userId && onViewUser && (
                <Button
                  title="Ver Perfil do Usuário"
                  variant="outline"
                  icon={<User size={16} color={colors.foreground} />}
                  onPress={() => {
                    if (log.userId) {
                      onClose()
                      onViewUser(log.userId)
                    }
                  }}
                />
              )}
              <Button title="Fechar Detalhes" onPress={onClose} />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
