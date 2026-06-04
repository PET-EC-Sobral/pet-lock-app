import {
  CheckCircle2,
  CloudLightning,
  CreditCard,
  Fingerprint,
  RefreshCw,
} from 'lucide-react-native'
import { Text, TouchableOpacity, View } from 'react-native'
import { useAppTheme } from '@/theme/provider'
import type { User, UserStatus } from '../types'

interface UserCardProps {
  user: User
  onPress: (user: User) => void
}

export function UserCard({ user, onPress }: UserCardProps) {
  const { colors, radius } = useAppTheme()

  const getStatusDetails = (status: UserStatus) => {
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
        return { label: 'PENDENTE', color: colors.warning, bg: '#fef9c3' } // Gold/yellow for pending
    }
  }

  const statusDetails = getStatusDetails(user.status)

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress(user)}
      style={{
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.sm,
        padding: 16,
        marginBottom: 12,
      }}
    >
      <View className="flex-row justify-between items-start mb-3">
        <View className="flex-1 mr-2">
          <Text
            style={{
              fontFamily: 'DMSans_700Bold',
              color: colors.foreground,
              fontSize: 16,
            }}
            numberOfLines={1}
          >
            {user.name}
          </Text>
          <Text
            style={{
              fontFamily: 'JetBrainsMono',
              color: colors.mutedForeground,
              fontSize: 11,
              marginTop: 2,
            }}
          >
            {user.id}
          </Text>
        </View>
        {/* Status Badge */}
        <View
          style={{
            backgroundColor: statusDetails.bg,
            borderRadius: radius.xl,
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}
        >
          <Text
            style={{
              fontFamily: 'DMSans_700Bold',
              color: statusDetails.color,
              fontSize: 10,
            }}
          >
            {statusDetails.label}
          </Text>
        </View>
      </View>

      {/* Middle Section: Credentials */}
      <View className="flex-row gap-4 mb-3">
        {/* RFID badge info */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <CreditCard
            size={14}
            color={
              user.credentials.includes('rfid')
                ? colors.primary
                : colors.mutedForeground
            }
          />
          <Text
            style={{
              fontFamily: 'DMSans_500Medium',
              color: user.credentials.includes('rfid')
                ? colors.foreground
                : colors.mutedForeground,
              fontSize: 12,
            }}
          >
            RFID
          </Text>
        </View>

        {/* Fingerprint badge info */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Fingerprint
            size={14}
            color={
              user.credentials.includes('digital')
                ? colors.primary
                : colors.mutedForeground
            }
          />
          <Text
            style={{
              fontFamily: 'DMSans_500Medium',
              color: user.credentials.includes('digital')
                ? colors.foreground
                : colors.mutedForeground,
              fontSize: 12,
            }}
          >
            Digital
          </Text>
        </View>
      </View>

      {/* Footer Section: Last Activity & Sync Status */}
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingTop: 10,
          marginTop: 4,
        }}
        className="flex-row justify-between items-center"
      >
        <Text
          style={{
            fontFamily: 'DMSans_400Regular',
            color: colors.mutedForeground,
            fontSize: 11,
          }}
        >
          Última ativ.: {user.lastActivity}
        </Text>

        {/* Cloud Sync indicator */}
        <View className="flex-row items-center gap-1">
          {user.syncStatus === 'synced' ? (
            <CheckCircle2 size={13} color={colors.primary} className="mr-1" />
          ) : user.syncStatus === 'error' ? (
            <CloudLightning
              size={13}
              color={colors.destructive}
              className="mr-1"
            />
          ) : (
            <RefreshCw
              size={12}
              color={colors.warning}
              className="mr-1 animate-spin"
            />
          )}
          <Text
            style={{
              fontFamily: 'DMSans_500Medium',
              color:
                user.syncStatus === 'synced'
                  ? colors.primary
                  : user.syncStatus === 'error'
                    ? colors.destructive
                    : colors.warning,
              fontSize: 11,
            }}
          >
            {user.syncStatus === 'synced'
              ? 'Sincronizado'
              : user.syncStatus === 'error'
                ? 'Erro'
                : 'Pendente'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  )
}
