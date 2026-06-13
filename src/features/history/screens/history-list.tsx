import {
  type NavigationProp,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native'
import {
  AlertCircle,
  Calendar,
  Fingerprint,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react-native'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { SectionList, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CustomHeader } from '@/components/ui/custom-header'
import { Input } from '@/components/ui/input'
import { supabase } from '@/services/supabase'
import { useAppTheme } from '@/theme/provider'
import { HistoryCard } from '../components/history-card'
import { HistoryDetailModal } from '../components/history-detail-modal'
import { METHOD_FILTERS, PERIOD_FILTERS, RESULT_FILTERS } from '../constants'
import type {
  AccessLog,
  HistoryMethodFilter,
  HistoryPeriodFilter,
  HistoryResultFilter,
} from '../types'

function getMonthName(monthStr: string) {
  const months: { [key: string]: string } = {
    '01': 'Janeiro',
    '02': 'Fevereiro',
    '03': 'Março',
    '04': 'Abril',
    '05': 'Maio',
    '06': 'Junho',
    '07': 'Julho',
    '08': 'Agosto',
    '09': 'Setembro',
    '10': 'Outubro',
    '11': 'Novembro',
    '12': 'Dezembro',
  }
  return months[monthStr] || ''
}

export function HistoryListScreen() {
  const { colors, radius, getLetterSpacing } = useAppTheme()
  const navigation =
    useNavigation<NavigationProp<{ users: { userId: string } }>>()

  // Search and filter states
  const [searchText, setSearchText] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [selectedPeriod, setSelectedPeriod] =
    useState<HistoryPeriodFilter>('all')
  const [selectedResult, setSelectedResult] =
    useState<HistoryResultFilter>('all')
  const [selectedMethod, setSelectedMethod] =
    useState<HistoryMethodFilter>('all')

  // Selected Log state
  const [selectedLog, setSelectedLog] = useState<AccessLog | null>(null)
  const [isDetailVisible, setIsDetailVisible] = useState(false)

  // Database logs state
  const [logs, setLogs] = useState<AccessLog[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const fetchHistory = useCallback(async () => {
    setIsLoading(true)
    try {
      let query = supabase
        .from('access_logs')
        .select(`
          id,
          user_id,
          rfid_uid,
          fingerprint_index,
          method,
          result,
          timestamp,
          lock_users ( name )
        `)
        .order('timestamp', { ascending: false })

      if (selectedResult !== 'all') {
        query = query.eq('result', selectedResult)
      }

      if (selectedMethod !== 'all') {
        query = query.eq('method', selectedMethod)
      }

      if (selectedPeriod === 'today') {
        const todayStr = new Date().toISOString().split('T')[0]
        query = query.gte('timestamp', `${todayStr}T00:00:00Z`)
      } else if (selectedPeriod === 'seven_days') {
        const sevenDaysAgo = new Date()
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
        query = query.gte('timestamp', sevenDaysAgo.toISOString())
      }

      const { data, error } = await query
      if (error) throw error

      if (data) {
        const mapped = data.map((item: any) => {
          const dateObj = new Date(item.timestamp)
          const dateString = dateObj.toISOString().split('T')[0]
          const timeString = dateObj.toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          })

          return {
            id: item.id,
            userId: item.user_id || undefined,
            userName: item.lock_users?.name || 'Usuário Desconhecido',
            date: dateString,
            time: timeString,
            method: item.method,
            result: item.result,
            credentialDetail:
              item.method === 'digital'
                ? `ID #${item.fingerprint_index}`
                : `UID: ${item.rfid_uid || 'N/A'}`,
            timestamp: `${dateString} ${timeString}`,
            syncStatus: 'synced' as const,
          }
        })
        setLogs(mapped)
      }
    } catch (err: any) {
      console.error('Error fetching history:', err)
    } finally {
      setIsLoading(false)
    }
  }, [selectedPeriod, selectedResult, selectedMethod])

  useFocusEffect(
    useCallback(() => {
      fetchHistory()
    }, [fetchHistory]),
  )

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  // Section List preparation & Filtering
  const sections = useMemo(() => {
    const filtered = logs.filter((log) => {
      // 1. Search text match
      const matchesSearch =
        log.userName.toLowerCase().includes(searchText.toLowerCase()) ||
        log.id.toLowerCase().includes(searchText.toLowerCase()) ||
        log.userId?.toLowerCase().includes(searchText.toLowerCase())

      return !!matchesSearch
    })

    // Grouping by Date
    const groups: { [key: string]: AccessLog[] } = {}
    for (const log of filtered) {
      if (!groups[log.date]) {
        groups[log.date] = []
      }
      groups[log.date].push(log)
    }

    // Transforming into section objects
    return Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map((dateStr) => {
        let title = dateStr
        const todayStr = new Date().toISOString().split('T')[0]
        const yesterday = new Date()
        yesterday.setDate(yesterday.getDate() - 1)
        const yesterdayStr = yesterday.toISOString().split('T')[0]

        if (dateStr === todayStr) {
          title = 'Hoje'
        } else if (dateStr === yesterdayStr) {
          title = 'Ontem'
        } else {
          const [year, month, day] = dateStr.split('-')
          const monthName = getMonthName(month)
          title = `${day} de ${monthName} de ${year}`
        }
        return {
          title,
          data: groups[dateStr],
        }
      })
  }, [logs, searchText])

  // Dynamic statistics
  const totalCount = useMemo(() => {
    return sections.reduce((acc, curr) => acc + curr.data.length, 0)
  }, [sections])

  const handleOpenDetail = (log: AccessLog) => {
    setSelectedLog(log)
    setIsDetailVisible(true)
  }

  const handleCloseDetail = () => {
    setIsDetailVisible(false)
    setSelectedLog(null)
  }

  const handleViewUser = (userId: string) => {
    // Navigate to users tab, passing the target userId as param
    navigation.navigate('users', { userId })
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <CustomHeader />

      {/* HEADER & SEARCH SECTION */}
      <View
        style={{
          paddingHorizontal: 24,
          paddingVertical: 16,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.card,
        }}
      >
        <View className="flex-row justify-between items-end">
          <View>
            <Text
              style={{
                fontFamily: 'Clash Display',
                fontWeight: 700,
                color: colors.foreground,
                fontSize: 28,
                letterSpacing: getLetterSpacing(28, 'tight'),
              }}
            >
              Histórico
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.mutedForeground,
                fontSize: 14,
                marginTop: 2,
              }}
            >
              {totalCount}{' '}
              {totalCount === 1 ? 'evento registrado' : 'eventos registrados'}
            </Text>
          </View>
        </View>

        {/* Search Input and Filter Toggle Button */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            marginTop: 16,
          }}
        >
          <View style={{ flex: 1 }}>
            <Input
              icon={Search}
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Buscar por usuário ou log..."
              autoCapitalize="none"
              autoCorrect={false}
              rightElement={
                searchText ? (
                  <TouchableOpacity
                    onPress={() => setSearchText('')}
                    hitSlop={8}
                  >
                    <X size={20} color={colors.mutedForeground} />
                  </TouchableOpacity>
                ) : null
              }
            />
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setShowFilters(!showFilters)}
            style={{
              backgroundColor: showFilters
                ? colors.primary
                : `${colors.muted}40`,
              borderColor: showFilters ? colors.primary : colors.border,
              borderWidth: 1,
              borderRadius: 16,
              width: 56,
              height: 56,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SlidersHorizontal
              size={20}
              color={showFilters ? colors.primaryForeground : colors.foreground}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* FILTERS CONTAINER */}
      {showFilters && (
        <View
          style={{
            paddingVertical: 10,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            backgroundColor: colors.background,
          }}
        >
          {/* Period Filters */}
          <View className="flex-row items-center px-6 mb-2">
            <Calendar
              size={13}
              color={colors.mutedForeground}
              className="mr-2"
            />
            <Text
              style={{
                fontFamily: 'DMSans_500Medium',
                color: colors.mutedForeground,
                fontSize: 11,
                width: 50,
              }}
            >
              Período:
            </Text>
            <View className="flex-row gap-2 flex-1">
              {PERIOD_FILTERS.map((f) => {
                const active = selectedPeriod === f.key
                return (
                  <TouchableOpacity
                    key={f.key}
                    onPress={() => setSelectedPeriod(f.key)}
                    style={{
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primary : colors.border,
                      borderWidth: 1,
                      borderRadius: radius.xl,
                      paddingHorizontal: 12,
                      paddingVertical: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: active
                          ? 'DMSans_700Bold'
                          : 'DMSans_500Medium',
                        color: active
                          ? colors.primaryForeground
                          : colors.mutedForeground,
                        fontSize: 11,
                      }}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>

          {/* Result Filters */}
          <View className="flex-row items-center px-6 mb-2">
            <AlertCircle
              size={13}
              color={colors.mutedForeground}
              className="mr-2"
            />
            <Text
              style={{
                fontFamily: 'DMSans_500Medium',
                color: colors.mutedForeground,
                fontSize: 11,
                width: 50,
              }}
            >
              Acesso:
            </Text>
            <View className="flex-row gap-2 flex-1">
              {RESULT_FILTERS.map((f) => {
                const active = selectedResult === f.key
                return (
                  <TouchableOpacity
                    key={f.key}
                    onPress={() => setSelectedResult(f.key)}
                    style={{
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primary : colors.border,
                      borderWidth: 1,
                      borderRadius: radius.xl,
                      paddingHorizontal: 12,
                      paddingVertical: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: active
                          ? 'DMSans_700Bold'
                          : 'DMSans_500Medium',
                        color: active
                          ? colors.primaryForeground
                          : colors.mutedForeground,
                        fontSize: 11,
                      }}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>

          {/* Method Filters */}
          <View className="flex-row items-center px-6">
            <Fingerprint
              size={13}
              color={colors.mutedForeground}
              className="mr-2"
            />
            <Text
              style={{
                fontFamily: 'DMSans_500Medium',
                color: colors.mutedForeground,
                fontSize: 11,
                width: 50,
              }}
            >
              Método:
            </Text>
            <View className="flex-row gap-2 flex-1">
              {METHOD_FILTERS.map((f) => {
                const active = selectedMethod === f.key
                return (
                  <TouchableOpacity
                    key={f.key}
                    onPress={() => setSelectedMethod(f.key)}
                    style={{
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primary : colors.border,
                      borderWidth: 1,
                      borderRadius: radius.xl,
                      paddingHorizontal: 12,
                      paddingVertical: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: active
                          ? 'DMSans_700Bold'
                          : 'DMSans_500Medium',
                        color: active
                          ? colors.primaryForeground
                          : colors.mutedForeground,
                        fontSize: 11,
                      }}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>
        </View>
      )}

      {/* SECTION LIST SECTION */}
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        onRefresh={fetchHistory}
        refreshing={isLoading}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: 120, // space for fixed tabbar
        }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <HistoryCard log={item} onPress={handleOpenDetail} />
        )}
        renderSectionHeader={({ section: { title } }) => (
          <View
            style={{
              backgroundColor: colors.background,
              paddingVertical: 12,
            }}
          >
            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.foreground,
                fontSize: 14,
                letterSpacing: 0.5,
              }}
            >
              {title}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <AlertCircle
              size={48}
              color={colors.mutedForeground}
              className="opacity-40 mb-3"
            />
            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.foreground,
                fontSize: 16,
              }}
            >
              Nenhum acesso encontrado
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.mutedForeground,
                fontSize: 14,
                textAlign: 'center',
                marginTop: 6,
                paddingHorizontal: 24,
              }}
            >
              Não há registros correspondentes aos filtros selecionados.
            </Text>
          </View>
        }
      />

      {/* DETAILS MODAL */}
      <HistoryDetailModal
        visible={isDetailVisible}
        log={selectedLog}
        onClose={handleCloseDetail}
        onViewUser={handleViewUser}
      />
    </SafeAreaView>
  )
}
