import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  Calendar,
  CreditCard,
  Edit2,
  Fingerprint,
  Mail,
  RefreshCw,
  Trash2,
  UserMinus,
  X,
} from 'lucide-react-native'
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { Button } from '@/components/ui/button'
import { useAppTheme } from '@/theme/provider'
import { FINGERPRINT_MAP } from '../constants'
import type { User } from '../types'

interface UserDetailModalProps {
  visible: boolean
  user: User | null
  onClose: () => void
  onEdit: (user: User) => void
  onToggleStatus: (user: User) => void
  onSync: (user: User) => void
  onDelete: (user: User) => void
}

export function UserDetailModal({
  visible,
  user,
  onClose,
  onEdit,
  onToggleStatus,
  onSync,
  onDelete,
}: UserDetailModalProps) {
  const { colors, radius } = useAppTheme()
  // biome-ignore lint/suspicious/noExplicitAny: navigation type
  const navigation = useNavigation<NativeStackNavigationProp<any>>()

  if (!user) return null

  const getStatusDetails = (status: User['status']) => {
    switch (status) {
      case 'active':
        return {
          label: 'ATIVO',
          color: colors.primary,
          bg: `${colors.primary}12`,
        }
      case 'blocked':
        return {
          label: 'BLOQUEADO',
          color: colors.destructive,
          bg: `${colors.destructive}12`,
        }
      default:
        return { label: 'PENDENTE', color: colors.warning, bg: '#fef9c3' }
    }
  }

  const _statusDetails = getStatusDetails(user.status)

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
          {/* Sheet Header */}
          <View className="flex-row justify-between items-center mb-6">
            <View className="flex-1">
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 22,
                }}
              >
                {user.name}
              </Text>
              <Text
                style={{
                  fontFamily: 'JetBrainsMono',
                  color: colors.mutedForeground,
                  fontSize: 12,
                  marginTop: 2,
                }}
              >
                ID: {user.id}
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
            {/* Personal Info Card */}
            <View
              style={{
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 16,
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 14,
                  marginBottom: 12,
                }}
              >
                Informações Pessoais
              </Text>

              {/* Email row */}
              <View className="flex-row items-center mb-3 gap-2">
                <Mail
                  size={16}
                  color={colors.mutedForeground}
                  className="mr-2"
                />
                <View>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 11,
                    }}
                  >
                    E-mail
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: colors.foreground,
                      fontSize: 13,
                    }}
                  >
                    {user.email || 'Não informado'}
                  </Text>
                </View>
              </View>

              {/* Created At row */}
              <View className="flex-row items-center gap-2">
                <Calendar
                  size={16}
                  color={colors.mutedForeground}
                  className="mr-2"
                />
                <View>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 11,
                    }}
                  >
                    Criado em
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: colors.foreground,
                      fontSize: 13,
                    }}
                  >
                    {user.createdAt} por {user.createdBy}
                  </Text>
                </View>
              </View>
            </View>

            {/* Credentials Details Card */}
            <View
              style={{
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 16,
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 14,
                  marginBottom: 12,
                }}
              >
                Credenciais Físicas
              </Text>

              {/* RFID Section */}
              <View
                style={{
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                  paddingBottom: 12,
                  marginBottom: 12,
                }}
                className="flex-row items-center justify-between"
              >
                <View className="flex-row items-center gap-2">
                  <CreditCard
                    size={18}
                    color={
                      user.credentials.includes('rfid')
                        ? colors.primary
                        : colors.mutedForeground
                    }
                    className="mr-2"
                  />
                  <View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_600SemiBold',
                        color: colors.foreground,
                        fontSize: 13,
                      }}
                    >
                      RFID (Cartão)
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'JetBrainsMono',
                        color: colors.mutedForeground,
                        fontSize: 11,
                        marginTop: 1,
                      }}
                    >
                      {user.rfidUid ? `UID: ${user.rfidUid}` : 'Não cadastrado'}
                    </Text>
                  </View>
                </View>
                {!user.credentials.includes('rfid') && (
                  <TouchableOpacity
                    style={{
                      backgroundColor: `${colors.primary}15`,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: radius.sm,
                    }}
                    onPress={() => {
                      onClose()
                      navigation.navigate('EnrollRfid', {
                        userId: user.id,
                        userName: user.name,
                      })
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color: colors.primary,
                        fontSize: 11,
                      }}
                    >
                      CADASTRAR
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Fingerprint Section */}
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Fingerprint
                    size={18}
                    color={
                      user.credentials.includes('digital')
                        ? colors.primary
                        : colors.mutedForeground
                    }
                    className="mr-2"
                  />
                  <View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_600SemiBold',
                        color: colors.foreground,
                        fontSize: 13,
                      }}
                    >
                      Digital (Biometria)
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.mutedForeground,
                        fontSize: 11,
                        marginTop: 1,
                      }}
                    >
                      {user.fingerprintIndex !== undefined
                        ? `Dedo: ${user.fingerprintName || FINGERPRINT_MAP[user.fingerprintIndex]} (Index: ${user.fingerprintIndex})`
                        : 'Não cadastrado'}
                    </Text>
                  </View>
                </View>
                {!user.credentials.includes('digital') && (
                  <TouchableOpacity
                    style={{
                      backgroundColor: `${colors.primary}15`,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: radius.sm,
                    }}
                    onPress={() => {
                      onClose()
                      navigation.navigate('EnrollFingerprint', {
                        userId: user.id,
                        userName: user.name,
                      })
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color: colors.primary,
                        fontSize: 11,
                      }}
                    >
                      CADASTRAR
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Administrative Actions */}
            <View style={{ gap: 10, marginTop: 8 }}>
              <Button
                title="Editar Usuário"
                variant="outline"
                icon={<Edit2 size={16} color={colors.foreground} />}
                onPress={() => onEdit(user)}
              />

              {user.syncStatus === 'error' && (
                <Button
                  title="Sincronizar com Nuvem"
                  variant="outline"
                  icon={<RefreshCw size={16} color={colors.foreground} />}
                  onPress={() => onSync(user)}
                />
              )}

              <Button
                title={
                  user.status === 'blocked'
                    ? 'Reativar Acesso'
                    : 'Revogar Acesso'
                }
                variant={user.status === 'blocked' ? 'primary' : 'outline'}
                icon={
                  <UserMinus
                    size={16}
                    color={
                      user.status === 'blocked'
                        ? colors.primaryForeground
                        : colors.destructive
                    }
                  />
                }
                textStyle={{
                  color:
                    user.status === 'blocked'
                      ? colors.primaryForeground
                      : colors.destructive,
                }}
                onPress={() => onToggleStatus(user)}
              />

              <Button
                title="Excluir Usuário"
                variant="outline"
                style={{
                  borderColor: colors.destructive,
                  backgroundColor: `${colors.destructive}10`,
                }}
                textStyle={{ color: colors.destructive }}
                icon={<Trash2 size={16} color={colors.destructive} />}
                onPress={() => onDelete(user)}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
