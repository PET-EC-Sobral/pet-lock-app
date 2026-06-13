import { useFocusEffect, useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  ArrowRight,
  Bluetooth,
  Clock,
  CreditCard,
  FileText,
  Fingerprint,
  Unlock,
  Users,
  Wifi,
} from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/ui/button'
import { CustomHeader } from '@/components/ui/custom-header'
import { supabase } from '@/services/supabase'
import { useAppTheme } from '@/theme/provider'
import { useLockConnection } from '../../locks/context/lock-connection-context'

export function HomeScreen() {
  const { colors, radius, shadows, getLetterSpacing } = useAppTheme()
  // biome-ignore lint/suspicious/noExplicitAny: standard react-navigation typings
  const navigation = useNavigation<NativeStackNavigationProp<any>>()

  const { connectionStatus, connectedDevice, wifiStatus, remoteOpen } =
    useLockConnection()

  const handleRemoteOpen = async () => {
    await remoteOpen()
  }

  const [activeUsersCount, setActiveUsersCount] = useState(0)
  const [biometricsCount, setBiometricsCount] = useState(0)
  const [pendingCmdsCount, setPendingCmdsCount] = useState(0)
  const [recentLogs, setRecentLogs] = useState<any[]>([])
  const [_isLoading, setIsLoading] = useState(false)

  const fetchDashboardData = useCallback(async () => {
    try {
      setIsLoading(true)

      // 1. Fetch active users count
      const { count: usersCount, error: usersError } = await supabase
        .from('lock_users')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')

      if (usersError) throw usersError
      setActiveUsersCount(usersCount || 0)

      // 2. Fetch active fingerprints count
      const { count: fingersCount, error: fingersError } = await supabase
        .from('fingerprint_credentials')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')

      if (fingersError) throw fingersError
      setBiometricsCount(fingersCount || 0)

      // 3. Fetch pending commands count
      const { count: cmdsCount, error: cmdsError } = await supabase
        .from('pending_commands')
        .select('*', { count: 'exact', head: true })
        .in('status', ['pending', 'sent'])

      if (cmdsError) throw cmdsError
      setPendingCmdsCount(cmdsCount || 0)

      // 4. Fetch 3 recent access logs
      const { data: logsData, error: logsError } = await supabase
        .from('access_logs')
        .select(`
          id,
          rfid_uid,
          fingerprint_index,
          method,
          result,
          timestamp,
          lock_users ( name )
        `)
        .order('timestamp', { ascending: false })
        .limit(3)

      if (logsError) throw logsError

      if (logsData) {
        const mappedLogs = logsData.map((log: any) => ({
          id: log.id,
          userName: log.lock_users?.name || 'Desconhecido',
          method: log.method,
          result: log.result,
          credentialDetail:
            log.method === 'digital'
              ? `ID #${log.fingerprint_index}`
              : `UID: ${log.rfid_uid || 'N/A'}`,
          time: log.timestamp
            ? new Date(log.timestamp).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'N/A',
        }))
        setRecentLogs(mappedLogs)
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData()
    }, [fetchDashboardData]),
  )

  useEffect(() => {
    const channel = supabase
      .channel('public:access_logs')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'access_logs' },
        () => {
          fetchDashboardData()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchDashboardData])

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <CustomHeader />

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Dynamic BLE Banner */}
        {connectionStatus !== 'connected' ? (
          <View
            style={{
              backgroundColor: `${colors.warning}10`,
              borderColor: `${colors.warning}30`,
              borderWidth: 1,
              borderRadius: radius.sm,
              padding: 16,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 16,
              marginBottom: 16,
            }}
          >
            <View className="flex-row items-center gap-2 flex-1 mr-4">
              <Bluetooth size={20} color={colors.warning} />
              <Text
                style={{
                  fontFamily: 'DMSans_500Medium',
                  color: colors.foreground,
                  fontSize: 13,
                  flex: 1,
                }}
              >
                Fechadura desconectada via Bluetooth local.
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('LockConnection')}
              style={{
                backgroundColor: colors.warning,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
              }}
            >
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 11,
                }}
              >
                Conectar
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View
            style={{
              backgroundColor: `${colors.primary}10`,
              borderColor: `${colors.primary}20`,
              borderWidth: 1,
              borderRadius: radius.sm,
              padding: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              marginTop: 16,
              marginBottom: 16,
            }}
          >
            <Bluetooth size={16} color={colors.primary} />
            <Text
              style={{
                fontFamily: 'DMSans_500Medium',
                color: colors.primary,
                fontSize: 12,
              }}
            >
              Conectado ao dispositivo: {connectedDevice}
            </Text>
          </View>
        )}

        {/* Section Title */}
        <View className="mt-4 mb-4">
          <Text
            style={{
              fontFamily: 'Clash Display',
              fontWeight: 700,
              color: colors.foreground,
              fontSize: 26,
              letterSpacing: getLetterSpacing(26, 'tight'),
            }}
          >
            Dashboard
          </Text>
        </View>

        {/* Device Status Card */}
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.base,
            padding: 20,
            marginBottom: 24,
            ...shadows,
          }}
        >
          <View className="flex-row justify-between items-center mb-4">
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
                  : 'ESP32 - Fechadura'}
              </Text>
              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 12,
                  marginTop: 2,
                }}
              >
                Status local do hardware
              </Text>
            </View>

            <View className="flex-row items-center gap-2">
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor:
                    connectionStatus === 'connected'
                      ? colors.primary
                      : colors.destructive,
                }}
              />
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color:
                    connectionStatus === 'connected'
                      ? colors.primary
                      : colors.destructive,
                  fontSize: 12,
                  textTransform: 'uppercase',
                }}
              >
                {connectionStatus === 'connected' ? 'Online' : 'Offline'}
              </Text>
            </View>
          </View>

          <View
            style={{ gap: 12 }}
            className="border-t border-b border-slate-100 dark:border-slate-800 py-4 mb-4"
          >
            {/* BLE connection stat */}
            <View className="flex-row justify-between items-center">
              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 13,
                }}
              >
                Bluetooth (BLE)
              </Text>
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color:
                    connectionStatus === 'connected'
                      ? colors.primary
                      : colors.mutedForeground,
                  fontSize: 13,
                }}
              >
                {connectionStatus === 'connected' ? 'Pareado' : 'Desconectado'}
              </Text>
            </View>

            {/* Wifi stat */}
            <View className="flex-row justify-between items-center">
              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 13,
                }}
              >
                Wi-Fi Fechadura
              </Text>
              <View className="flex-row items-center gap-1.5">
                <Wifi
                  size={14}
                  color={
                    connectionStatus === 'connected' &&
                    wifiStatus === 'connected'
                      ? colors.primary
                      : colors.mutedForeground
                  }
                />
                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color:
                      connectionStatus === 'connected' &&
                      wifiStatus === 'connected'
                        ? colors.primary
                        : colors.mutedForeground,
                    fontSize: 13,
                  }}
                >
                  {connectionStatus === 'connected' &&
                  wifiStatus === 'connected'
                    ? 'Conectado'
                    : 'Indisponível'}
                </Text>
              </View>
            </View>

            {/* Last synchronization status */}
            <View className="flex-row justify-between items-center">
              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 13,
                }}
              >
                Último Sync Nuvem
              </Text>
              <Text
                style={{
                  fontFamily: 'DMSans_500Medium',
                  color: colors.foreground,
                  fontSize: 13,
                }}
              >
                {connectionStatus === 'connected'
                  ? 'Há 2 min (Automático)'
                  : 'Pendente de conexão'}
              </Text>
            </View>
          </View>

          {/* CTA controls inside Card */}
          {connectionStatus === 'connected' ? (
            <Button
              title="Abertura Remota (BLE)"
              icon={<Unlock size={18} color={colors.primaryForeground} />}
              onPress={handleRemoteOpen}
            />
          ) : (
            <Button
              title="Gerenciar Conexão Bluetooth"
              variant="outline"
              icon={<Bluetooth size={16} color={colors.foreground} />}
              onPress={() => navigation.navigate('LockConnection')}
            />
          )}
        </View>

        {/* Metric Cards Grid */}
        <Text
          style={{
            fontFamily: 'DMSans_700Bold',
            color: colors.foreground,
            fontSize: 14,
            marginBottom: 12,
          }}
        >
          Resumo Operacional
        </Text>

        <View className="flex-row gap-4 mb-3">
          {/* Active Users */}
          <View
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: radius.sm,
              padding: 16,
              ...shadows,
            }}
          >
            <View className="flex-row justify-between items-center mb-2">
              <Users size={16} color={colors.primary} />
              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 10,
                }}
              >
                ATIVOS
              </Text>
            </View>
            <Text
              style={{
                fontFamily: 'Clash Display',
                fontWeight: 700,
                fontSize: 24,
                color: colors.foreground,
              }}
            >
              {activeUsersCount}
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.mutedForeground,
                fontSize: 11,
                marginTop: 4,
              }}
            >
              Usuários ativos
            </Text>
          </View>

          {/* Registered Credentials */}
          <View
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: radius.sm,
              padding: 16,
              ...shadows,
            }}
          >
            <View className="flex-row justify-between items-center mb-2">
              <Fingerprint size={16} color={colors.primary} />
              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 10,
                }}
              >
                BIOMETRIAS
              </Text>
            </View>
            <Text
              style={{
                fontFamily: 'Clash Display',
                fontWeight: 700,
                fontSize: 24,
                color: colors.foreground,
              }}
            >
              {biometricsCount}
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.mutedForeground,
                fontSize: 11,
                marginTop: 4,
              }}
            >
              Digitais gravadas
            </Text>
          </View>
        </View>

        {/* Pending Commands Card (Full width in second row) */}
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.sm,
            padding: 16,
            marginBottom: 24,
            ...shadows,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View className="flex-row items-center gap-3">
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: `${colors.primary}12`,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Clock size={18} color={colors.primary} />
            </View>
            <View>
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 14,
                }}
              >
                Comandos na Fila
              </Text>
              <Text
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 11,
                  marginTop: 2,
                }}
              >
                Ações pendentes de envio ao hardware
              </Text>
            </View>
          </View>
          <View
            style={{
              backgroundColor:
                pendingCmdsCount > 0
                  ? `${colors.warning}15`
                  : `${colors.muted}`,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 12,
            }}
          >
            <Text
              style={{
                fontFamily: 'JetBrainsMono',
                color:
                  pendingCmdsCount > 0
                    ? colors.warning
                    : colors.mutedForeground,
                fontWeight: '700',
                fontSize: 14,
              }}
            >
              {pendingCmdsCount}
            </Text>
          </View>
        </View>

        {/* Shortcuts */}
        <Text
          style={{
            fontFamily: 'DMSans_700Bold',
            color: colors.foreground,
            fontSize: 14,
            marginBottom: 12,
          }}
        >
          Atalhos Rápidos
        </Text>

        <View style={{ gap: 12, marginBottom: 24 }}>
          {/* Row 1 */}
          <View className="flex-row gap-3">
            {/* Scan button shortcut */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.navigate('LockConnection')}
              style={{
                flex: 1,
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 14,
                alignItems: 'center',
                justifyContent: 'center',
                ...shadows,
              }}
            >
              <Bluetooth size={20} color={colors.foreground} />
              <Text
                style={{
                  fontFamily: 'DMSans_500Medium',
                  color: colors.foreground,
                  fontSize: 12,
                  marginTop: 6,
                  textAlign: 'center',
                }}
              >
                BLE Fechadura
              </Text>
            </TouchableOpacity>

            {/* Users list shortcut */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.navigate('users')}
              style={{
                flex: 1,
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 14,
                alignItems: 'center',
                justifyContent: 'center',
                ...shadows,
              }}
            >
              <Users size={20} color={colors.foreground} />
              <Text
                style={{
                  fontFamily: 'DMSans_500Medium',
                  color: colors.foreground,
                  fontSize: 12,
                  marginTop: 6,
                  textAlign: 'center',
                }}
              >
                Gerenciar Usuários
              </Text>
            </TouchableOpacity>
          </View>

          {/* Row 2 */}
          <View className="flex-row gap-3">
            {/* Pending commands shortcut */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.navigate('PendingCommands')}
              style={{
                flex: 1,
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 14,
                alignItems: 'center',
                justifyContent: 'center',
                ...shadows,
              }}
            >
              <Clock size={20} color={colors.foreground} />
              <Text
                style={{
                  fontFamily: 'DMSans_500Medium',
                  color: colors.foreground,
                  fontSize: 12,
                  marginTop: 6,
                  textAlign: 'center',
                }}
              >
                Comandos Pendentes
              </Text>
            </TouchableOpacity>

            {/* History shortcut */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.navigate('history')}
              style={{
                flex: 1,
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 14,
                alignItems: 'center',
                justifyContent: 'center',
                ...shadows,
              }}
            >
              <FileText size={20} color={colors.foreground} />
              <Text
                style={{
                  fontFamily: 'DMSans_500Medium',
                  color: colors.foreground,
                  fontSize: 12,
                  marginTop: 6,
                  textAlign: 'center',
                }}
              >
                Logs Acesso
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Access logs */}
        <View className="flex-row justify-between items-center mb-3">
          <Text
            style={{
              fontFamily: 'DMSans_700Bold',
              color: colors.foreground,
              fontSize: 14,
            }}
          >
            Acessos Recentes
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('history')}
            className="flex-row items-center gap-1"
          >
            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.primary,
                fontSize: 12,
              }}
            >
              Ver tudo
            </Text>
            <ArrowRight size={14} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Recent logs list rendering */}
        <View style={{ gap: 10 }}>
          {recentLogs.length === 0 ? (
            <View
              style={{
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 24,
                alignItems: 'center',
                justifyContent: 'center',
                ...shadows,
              }}
            >
              <Text
                style={{
                  fontFamily: 'DMSans_500Medium',
                  color: colors.mutedForeground,
                  fontSize: 13,
                }}
              >
                Nenhum acesso registrado recentemente.
              </Text>
            </View>
          ) : (
            recentLogs.map((log) => (
              <View
                key={log.id}
                style={{
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: radius.sm,
                  padding: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  ...shadows,
                }}
              >
                <View className="flex-row items-center gap-3">
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor:
                        log.result === 'authorized'
                          ? `${colors.primary}12`
                          : `${colors.destructive}12`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {log.method === 'digital' ? (
                      <Fingerprint
                        size={18}
                        color={
                          log.result === 'authorized'
                            ? colors.primary
                            : colors.destructive
                        }
                      />
                    ) : (
                      <CreditCard
                        size={18}
                        color={
                          log.result === 'authorized'
                            ? colors.primary
                            : colors.destructive
                        }
                      />
                    )}
                  </View>

                  <View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color: colors.foreground,
                        fontSize: 13,
                      }}
                    >
                      {log.userName}
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.mutedForeground,
                        fontSize: 11,
                        marginTop: 2,
                      }}
                    >
                      {log.method === 'digital' ? 'Biometria' : 'Cartão RFID'} •{' '}
                      {log.credentialDetail}
                    </Text>
                  </View>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text
                    style={{
                      fontFamily: 'JetBrainsMono',
                      color: colors.mutedForeground,
                      fontSize: 11,
                    }}
                  >
                    {log.time}
                  </Text>

                  <View
                    style={{
                      backgroundColor:
                        log.result === 'authorized'
                          ? `${colors.primary}12`
                          : `${colors.destructive}12`,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 8,
                      marginTop: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color:
                          log.result === 'authorized'
                            ? colors.primary
                            : colors.destructive,
                        fontSize: 9,
                      }}
                    >
                      {log.result === 'authorized' ? 'PERMITIDO' : 'NEGADO'}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
