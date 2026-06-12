import { CreditCard, Fingerprint } from 'lucide-react-native'
import { Text, TouchableOpacity, View } from 'react-native'
import { useAppTheme } from '@/theme/provider'
import type { AccessLog } from '../types'

interface HistoryCardProps {
  log: AccessLog
  onPress: (log: AccessLog) => void
}

export function HistoryCard({ log, onPress }: HistoryCardProps) {
  const { colors, radius } = useAppTheme()

  const isDenied = log.result === 'denied'

  const badgeBg = isDenied ? `${colors.destructive}15` : `${colors.primary}15`
  const badgeColor = isDenied ? colors.destructive : colors.primary
  const badgeText = isDenied ? 'NEGADO' : 'AUTORIZADO'

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress(log)}
      style={{
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.sm,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      {/* Time column (Prominent) */}
      <View style={{ width: 64, marginRight: 12 }}>
        <Text
          style={{
            fontFamily: 'JetBrainsMono',
            color: colors.foreground,
            fontSize: 16,
            fontWeight: 'bold',
          }}
        >
          {log.time}
        </Text>
        <Text
          style={{
            fontFamily: 'DMSans_400Regular',
            color: colors.mutedForeground,
            fontSize: 11,
            marginTop: 2,
          }}
        >
          Acesso
        </Text>
      </View>

      {/* User and Method Info */}
      <View style={{ flex: 1, marginRight: 8 }}>
        <Text
          style={{
            fontFamily: 'DMSans_700Bold',
            color: isDenied ? colors.destructive : colors.foreground,
            fontSize: 15,
          }}
          numberOfLines={1}
        >
          {log.userName}
        </Text>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            marginTop: 4,
          }}
        >
          {log.method === 'rfid' ? (
            <CreditCard
              size={13}
              color={isDenied ? colors.destructive : colors.primary}
            />
          ) : (
            <Fingerprint
              size={13}
              color={isDenied ? colors.destructive : colors.primary}
            />
          )}
          <Text
            style={{
              fontFamily: 'DMSans_500Medium',
              color: colors.mutedForeground,
              fontSize: 12,
            }}
          >
            {log.method === 'rfid' ? 'RFID' : 'Digital'}
          </Text>
        </View>
      </View>

      {/* Badge Status */}
      <View
        style={{
          backgroundColor: badgeBg,
          borderRadius: radius.xl,
          paddingHorizontal: 10,
          paddingVertical: 5,
        }}
      >
        <Text
          style={{
            fontFamily: 'DMSans_700Bold',
            color: badgeColor,
            fontSize: 10,
            letterSpacing: 0.5,
          }}
        >
          {badgeText}
        </Text>
      </View>
    </TouchableOpacity>
  )
}
