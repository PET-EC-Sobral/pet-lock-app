import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bluetooth,
  Calendar,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Cpu,
  Download,
  Edit3,
  Key,
  PlusCircle,
  Search,
  Terminal,
  Trash2,
  User,
  X,
} from 'lucide-react-native'
import { useMemo, useState } from 'react'
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAppTheme } from '@/theme/provider'

export interface TechnicalLog {
  id: string
  type:
    | 'login_admin'
    | 'create_user'
    | 'edit_user'
    | 'revoke_credential'
    | 'enable_enroll'
    | 'ble_failure'
    | 'sync_failure'
  title: string
  description: string
  operatorName: string
  operatorEmail: string
  deviceInfo: string
  status: 'success' | 'failure' | 'warning'
  timestamp: string
  payload: object
}

const INITIAL_LOGS: TechnicalLog[] = [
  {
    id: 'LOG-307',
    type: 'login_admin',
    title: 'Login Administrativo Efetuado',
    description: 'Sessão iniciada com sucesso via autenticação Supabase Auth.',
    operatorName: 'Lucas Furtado',
    operatorEmail: 'lucas.furtado@petlock.com.br',
    deviceInfo: 'iPhone 15 Pro - iOS 17.4 (App)',
    status: 'success',
    timestamp: 'Hoje, 14:52:06',
    payload: {
      auth_provider: 'supabase',
      session_id: 'sess_9f02931a-e83c-4b67-bf10-721ac82b3d11',
      client_ip: '177.105.82.14',
      token_expiration: '2026-06-12T22:52:06.000Z',
      user_agent: 'Expo/2.30.4 (iOS 17.4; iPhone 15 Pro)',
    },
  },
  {
    id: 'LOG-306',
    type: 'sync_failure',
    title: 'Falha de Sincronização em Nuvem',
    description:
      'Não foi possível enviar comandos offline para o Supabase (Timeout).',
    operatorName: 'Sistema',
    operatorEmail: 'system@petlock.com.br',
    deviceInfo: 'App Background worker',
    status: 'failure',
    timestamp: 'Hoje, 14:15:30',
    payload: {
      target_endpoint: 'https://api.supabase.co/rest/v1/pending_commands',
      http_status: 504,
      error_message: 'Gateway Timeout / Connection Refused',
      retry_attempt: 3,
      offline_queue_size: 2,
    },
  },
  {
    id: 'LOG-305',
    type: 'enable_enroll',
    title: 'Modo de Cadastro BLE Ativado',
    description:
      'Solicitação local enviada à fechadura para escaneamento de credenciais.',
    operatorName: 'Lucas Furtado',
    operatorEmail: 'lucas.furtado@petlock.com.br',
    deviceInfo: 'ESP32-Lock v1.2 (BLE Connected)',
    status: 'success',
    timestamp: 'Hoje, 11:40:12',
    payload: {
      action: 'activate_enroll',
      device_mac: '24:0A:C4:8A:58:3C',
      duration_seconds: 120,
      protocol_version: '1.0-AES',
      ble_signal_dbm: -64,
    },
  },
  {
    id: 'LOG-304',
    type: 'revoke_credential',
    title: 'Revogação de Credencial Executada',
    description:
      'Cartão RFID UID E5:F6:G7:H8 revogado e marcado para exclusão física.',
    operatorName: 'Mariana Silva',
    operatorEmail: 'mariana.silva@petlock.com.br',
    deviceInfo: 'Vite Administration Dashboard',
    status: 'success',
    timestamp: 'Ontem, 16:30:45',
    payload: {
      target_user_id: 'USR-003',
      target_user_name: 'Carla Costa',
      credential_type: 'rfid',
      rfid_uid: 'E5:F6:G7:H8',
      supabase_sync: 'completed',
      esp32_command_queued: 'CMD-104',
    },
  },
  {
    id: 'LOG-303',
    type: 'ble_failure',
    title: 'Falha de Conexão Bluetooth (BLE)',
    description:
      'Conexão interrompida de forma inesperada durante envio de payload.',
    operatorName: 'Lucas Furtado',
    operatorEmail: 'lucas.furtado@petlock.com.br',
    deviceInfo: 'ESP32-Lock (Desconectado)',
    status: 'failure',
    timestamp: '10 Jun 2026, 09:22:18',
    payload: {
      error_code: 'GATT_CONN_TIMEOUT',
      error_id: 133,
      rssi_at_failure: -89,
      last_known_service_uuid: '4fafc201-1fb5-459e-8fcc-c5c9c331914b',
      active_transfer: 'fingerprint_index_sync',
    },
  },
  {
    id: 'LOG-302',
    type: 'edit_user',
    title: 'Edição de Cadastro de Usuário',
    description: 'Atualização de e-mail e notas internas no perfil do usuário.',
    operatorName: 'Mariana Silva',
    operatorEmail: 'mariana.silva@petlock.com.br',
    deviceInfo: 'Vite Administration Dashboard',
    status: 'success',
    timestamp: '09 Jun 2026, 17:15:00',
    payload: {
      user_id: 'USR-002',
      fields_modified: {
        email: 'bruno.souza.new@email.com',
        notes: 'Acesso temporário prorrogado até fim de junho.',
      },
      previous_values: {
        email: 'bruno.souza@email.com',
        notes: 'Acesso temporário padrão.',
      },
    },
  },
  {
    id: 'LOG-301',
    type: 'create_user',
    title: 'Cadastro de Novo Usuário',
    description:
      'Novo usuário inserido localmente aguardando associação física.',
    operatorName: 'Lucas Furtado',
    operatorEmail: 'lucas.furtado@petlock.com.br',
    deviceInfo: 'Android 14 (App)',
    status: 'success',
    timestamp: '08 Jun 2026, 10:05:12',
    payload: {
      user_id: 'USR-004',
      name: 'Daniel Lima',
      email: 'daniel.lima@empresa.com',
      initial_status: 'pending',
      linked_credentials: [],
      creator_role: 'SUPER_ADMIN',
    },
  },
  {
    id: 'LOG-300',
    type: 'ble_failure',
    title: 'Alerta: Sinal BLE Fraco Detectado',
    description:
      'A intensidade do sinal Bluetooth com a fechadura está abaixo do limite recomendado.',
    operatorName: 'Sistema',
    operatorEmail: 'system@petlock.com.br',
    deviceInfo: 'ESP32-Lock (Conectado)',
    status: 'warning',
    timestamp: '07 Jun 2026, 15:44:02',
    payload: {
      rssi: -94,
      threshold_warning: -85,
      recommendation: 'Aproxime o smartphone do leitor eletrônico.',
      device_mac: '24:0A:C4:8A:58:3C',
    },
  },
]

type LogCategoryFilter = 'all' | 'operations' | 'hardware' | 'sync' | 'security'
type LogStatusFilter = 'all' | 'success' | 'failure' | 'warning'

interface CategoryTab {
  type: LogCategoryFilter
  label: string
}

interface StatusTab {
  type: LogStatusFilter
  label: string
}

const CATEGORY_TABS: CategoryTab[] = [
  { type: 'all', label: 'Todos' },
  { type: 'operations', label: 'Operações' },
  { type: 'hardware', label: 'Hardware (BLE)' },
  { type: 'sync', label: 'Sincronização' },
  { type: 'security', label: 'Segurança' },
]

const STATUS_TABS: StatusTab[] = [
  { type: 'all', label: 'Todos Status' },
  { type: 'success', label: 'Sucesso' },
  { type: 'failure', label: 'Falha / Erro' },
  { type: 'warning', label: 'Avisos' },
]

export function TechnicalLogsScreen() {
  const { colors, radius, shadows } = useAppTheme()
  // biome-ignore lint/suspicious/noExplicitAny: navigation use standard RN types
  const navigation = useNavigation<NativeStackNavigationProp<any>>()

  // State
  const [logs] = useState<TechnicalLog[]>(INITIAL_LOGS)
  const [searchText, setSearchText] = useState('')
  const [selectedCategory, setSelectedCategory] =
    useState<LogCategoryFilter>('all')
  const [selectedStatus, setSelectedStatus] = useState<LogStatusFilter>('all')
  const [selectedLog, setSelectedLog] = useState<TechnicalLog | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)

  const handleGoBack = () => {
    navigation.goBack()
  }

  // Filter Logic
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // Search matches title, description, operator, email, id
      const matchesSearch =
        log.title.toLowerCase().includes(searchText.toLowerCase()) ||
        log.description.toLowerCase().includes(searchText.toLowerCase()) ||
        log.operatorName.toLowerCase().includes(searchText.toLowerCase()) ||
        log.operatorEmail.toLowerCase().includes(searchText.toLowerCase()) ||
        log.id.toLowerCase().includes(searchText.toLowerCase())

      if (!matchesSearch) return false

      // Category matches type mapping
      let matchesCategory = true
      if (selectedCategory !== 'all') {
        switch (selectedCategory) {
          case 'operations':
            matchesCategory =
              log.type === 'create_user' || log.type === 'edit_user'
            break
          case 'hardware':
            matchesCategory =
              log.type === 'ble_failure' || log.type === 'enable_enroll'
            break
          case 'sync':
            matchesCategory = log.type === 'sync_failure'
            break
          case 'security':
            matchesCategory =
              log.type === 'login_admin' || log.type === 'revoke_credential'
            break
        }
      }

      if (!matchesCategory) return false

      // Status matches success, warning, failure
      if (selectedStatus !== 'all') {
        if (log.status !== selectedStatus) return false
      }

      return true
    })
  }, [logs, searchText, selectedCategory, selectedStatus])

  // Get color and icon based on log type
  const getLogTypeVisuals = (type: TechnicalLog['type']) => {
    switch (type) {
      case 'login_admin':
        return { icon: <Key size={16} color="#3b82f6" />, label: 'LOGIN' }
      case 'create_user':
        return {
          icon: <PlusCircle size={16} color={colors.primary} />,
          label: 'CADASTRO',
        }
      case 'edit_user':
        return { icon: <Edit3 size={16} color="#eab308" />, label: 'EDIÇÃO' }
      case 'revoke_credential':
        return {
          icon: <Trash2 size={16} color={colors.destructive} />,
          label: 'REVOGAÇÃO',
        }
      case 'enable_enroll':
        return {
          icon: <Bluetooth size={16} color={colors.primary} />,
          label: 'BLE LOCAL',
        }
      case 'ble_failure':
        return {
          icon: <Bluetooth size={16} color={colors.destructive} />,
          label: 'ERRO BLE',
        }
      case 'sync_failure':
        return {
          icon: <CloudOff size={16} color={colors.destructive} />,
          label: 'SYNC NUVEM',
        }
      default:
        return {
          icon: <Terminal size={16} color={colors.mutedForeground} />,
          label: 'LOG',
        }
    }
  }

  // Get status pill design
  const getStatusVisuals = (status: TechnicalLog['status']) => {
    switch (status) {
      case 'success':
        return {
          label: 'SUCESSO',
          color: colors.primary,
          bg: `${colors.primary}12`,
          icon: <CheckCircle2 size={12} color={colors.primary} />,
        }
      case 'failure':
        return {
          label: 'FALHA',
          color: colors.destructive,
          bg: `${colors.destructive}12`,
          icon: <AlertCircle size={12} color={colors.destructive} />,
        }
      case 'warning':
        return {
          label: 'AVISO',
          color: '#eab308',
          bg: '#eab30812',
          icon: <AlertTriangle size={12} color="#eab308" />,
        }
    }
  }

  const handleOpenDetail = (log: TechnicalLog) => {
    setSelectedLog(log)
    setIsDetailOpen(true)
  }

  const handleCopyPayload = () => {
    if (selectedLog) {
      Alert.alert(
        'Copiado',
        'O payload técnico do evento foi copiado para a área de transferência com sucesso (simulado).',
      )
    }
  }

  const handleExportLog = () => {
    if (selectedLog) {
      Alert.alert(
        'Exportação Concluída',
        `Arquivo petlock_log_${selectedLog.id.toLowerCase()}.txt gerado na pasta de Downloads (simulado).`,
      )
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
          backgroundColor: colors.card,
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
            Logs Técnicos e Auditoria
          </Text>
          <Text
            style={{
              fontFamily: 'DMSans_400Regular',
              color: colors.mutedForeground,
              fontSize: 12,
              marginTop: 2,
            }}
          >
            Auditoria de hardware, sync em nuvem e IAM
          </Text>
        </View>
      </View>

      {/* Search Input */}
      <View
        style={{
          paddingHorizontal: 24,
          paddingTop: 16,
          paddingBottom: 8,
          backgroundColor: colors.background,
        }}
      >
        <Input
          icon={Search}
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Pesquisar logs por termo, ID ou operador..."
          autoCapitalize="none"
          autoCorrect={false}
          rightElement={
            searchText ? (
              <TouchableOpacity onPress={() => setSearchText('')} hitSlop={8}>
                <X size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            ) : null
          }
        />
      </View>

      {/* Filters Containers */}
      <View style={{ backgroundColor: colors.background, paddingBottom: 8 }}>
        {/* Event Type Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingVertical: 4,
          }}
        >
          {CATEGORY_TABS.map((tab) => {
            const isActive = selectedCategory === tab.type
            return (
              <TouchableOpacity
                key={tab.type}
                onPress={() => setSelectedCategory(tab.type)}
                style={{
                  backgroundColor: isActive ? colors.primary : colors.card,
                  borderColor: isActive ? colors.primary : colors.border,
                  borderWidth: 1,
                  borderRadius: radius.xl,
                  paddingHorizontal: 14,
                  paddingVertical: 6,
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    fontFamily: isActive
                      ? 'DMSans_700Bold'
                      : 'DMSans_500Medium',
                    color: isActive
                      ? colors.primaryForeground
                      : colors.mutedForeground,
                    fontSize: 12,
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>

        {/* Status Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingVertical: 4,
            marginTop: 4,
          }}
        >
          {STATUS_TABS.map((tab) => {
            const isActive = selectedStatus === tab.type
            return (
              <TouchableOpacity
                key={tab.type}
                onPress={() => setSelectedStatus(tab.type)}
                style={{
                  backgroundColor: isActive ? colors.foreground : colors.card,
                  borderColor: isActive ? colors.foreground : colors.border,
                  borderWidth: 1,
                  borderRadius: radius.xl,
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    fontFamily: isActive
                      ? 'DMSans_700Bold'
                      : 'DMSans_500Medium',
                    color: isActive
                      ? colors.background
                      : colors.mutedForeground,
                    fontSize: 11,
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {/* Logs List */}
      <FlatList
        data={filteredLogs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 8,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="items-center justify-center py-12">
            <AlertCircle
              size={48}
              color={colors.mutedForeground}
              className="opacity-50 mb-3"
            />
            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.foreground,
                fontSize: 16,
              }}
            >
              Nenhum log operacional encontrado
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.mutedForeground,
                fontSize: 13,
                textAlign: 'center',
                marginTop: 6,
                paddingHorizontal: 20,
              }}
            >
              Tente redefinir os filtros selecionados ou refine sua busca.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const typeVisual = getLogTypeVisuals(item.type)
          const statusVisual = getStatusVisuals(item.status)

          return (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleOpenDetail(item)}
              style={{
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.sm,
                padding: 16,
                marginBottom: 12,
                ...shadows,
              }}
            >
              {/* Card Title Header */}
              <View className="flex-row justify-between items-center mb-2">
                <View className="flex-row items-center gap-2 flex-1 mr-2">
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      backgroundColor: `${colors.muted}40`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {typeVisual.icon}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: 'DMSans_700Bold',
                      color: colors.foreground,
                      fontSize: 14,
                      flex: 1,
                    }}
                  >
                    {item.title}
                  </Text>
                </View>

                {/* Status Badges */}
                <View
                  style={{
                    backgroundColor: statusVisual.bg,
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  {statusVisual.icon}
                  <Text
                    style={{
                      fontFamily: 'DMSans_700Bold',
                      color: statusVisual.color,
                      fontSize: 8,
                    }}
                  >
                    {statusVisual.label}
                  </Text>
                </View>
              </View>

              {/* Description */}
              <Text
                numberOfLines={2}
                style={{
                  fontFamily: 'DMSans_400Regular',
                  color: colors.mutedForeground,
                  fontSize: 12.5,
                  lineHeight: 18,
                  marginBottom: 12,
                }}
              >
                {item.description}
              </Text>

              {/* Card Footer details */}
              <View className="flex-row justify-between items-center border-t border-slate-100 dark:border-slate-800 pt-3 flex-wrap gap-2">
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 11,
                  }}
                >
                  Por: {item.operatorName} • {item.id}
                </Text>
                <Text
                  style={{
                    fontFamily: 'JetBrainsMono',
                    color: colors.mutedForeground,
                    fontSize: 10.5,
                  }}
                >
                  {item.timestamp}
                </Text>
              </View>
            </TouchableOpacity>
          )
        }}
      />

      {/* Log Detail Modal */}
      <Modal
        visible={isDetailOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsDetailOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: colors.background,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              padding: 24,
              borderWidth: 1,
              borderColor: colors.border,
              maxHeight: '90%',
            }}
          >
            {/* Modal Header */}
            <View className="flex-row justify-between items-center mb-6">
              <View className="flex-1 mr-4">
                <View className="flex-row items-center gap-2">
                  <Text
                    style={{
                      fontFamily: 'JetBrainsMono',
                      color: colors.primary,
                      fontSize: 12,
                    }}
                  >
                    {selectedLog?.id}
                  </Text>
                  {selectedLog && (
                    <View
                      style={{
                        backgroundColor: getStatusVisuals(selectedLog.status)
                          .bg,
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 4,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: 'DMSans_700Bold',
                          color: getStatusVisuals(selectedLog.status).color,
                          fontSize: 8,
                        }}
                      >
                        {getStatusVisuals(selectedLog.status).label}
                      </Text>
                    </View>
                  )}
                </View>
                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color: colors.foreground,
                    fontSize: 18,
                    marginTop: 2,
                  }}
                >
                  {selectedLog?.title}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsDetailOpen(false)}
                hitSlop={12}
              >
                <X size={24} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ marginBottom: 20 }}
            >
              <View style={{ gap: 16 }}>
                {/* Meta details list */}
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
                  <View className="flex-row justify-between items-center">
                    <View className="flex-row items-center gap-2">
                      <User size={14} color={colors.mutedForeground} />
                      <Text
                        style={{
                          fontFamily: 'DMSans_500Medium',
                          color: colors.mutedForeground,
                          fontSize: 12,
                        }}
                      >
                        Operador Responsável
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color: colors.foreground,
                        fontSize: 12,
                      }}
                    >
                      {selectedLog?.operatorName}
                    </Text>
                  </View>

                  <View className="flex-row justify-between items-center">
                    <View className="flex-row items-center gap-2">
                      <Cloud size={14} color={colors.mutedForeground} />
                      <Text
                        style={{
                          fontFamily: 'DMSans_500Medium',
                          color: colors.mutedForeground,
                          fontSize: 12,
                        }}
                      >
                        E-mail do Operador
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.foreground,
                        fontSize: 12,
                      }}
                    >
                      {selectedLog?.operatorEmail}
                    </Text>
                  </View>

                  <View className="flex-row justify-between items-center">
                    <View className="flex-row items-center gap-2">
                      <Cpu size={14} color={colors.mutedForeground} />
                      <Text
                        style={{
                          fontFamily: 'DMSans_500Medium',
                          color: colors.mutedForeground,
                          fontSize: 12,
                        }}
                      >
                        Dispositivo Origem
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontFamily: 'DMSans_400Regular',
                        color: colors.foreground,
                        fontSize: 12,
                      }}
                    >
                      {selectedLog?.deviceInfo}
                    </Text>
                  </View>

                  <View className="flex-row justify-between items-center">
                    <View className="flex-row items-center gap-2">
                      <Calendar size={14} color={colors.mutedForeground} />
                      <Text
                        style={{
                          fontFamily: 'DMSans_500Medium',
                          color: colors.mutedForeground,
                          fontSize: 12,
                        }}
                      >
                        Carimbo de data/hora
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontFamily: 'JetBrainsMono',
                        color: colors.foreground,
                        fontSize: 12,
                      }}
                    >
                      {selectedLog?.timestamp}
                    </Text>
                  </View>
                </View>

                {/* Description block */}
                <View>
                  <Text
                    style={{
                      fontFamily: 'DMSans_700Bold',
                      color: colors.foreground,
                      fontSize: 13,
                      marginBottom: 6,
                    }}
                  >
                    Descrição
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.foreground,
                      fontSize: 13,
                      lineHeight: 18,
                    }}
                  >
                    {selectedLog?.description}
                  </Text>
                </View>

                {/* Technical JSON Code Block */}
                <View>
                  <Text
                    style={{
                      fontFamily: 'DMSans_700Bold',
                      color: colors.foreground,
                      fontSize: 13,
                      marginBottom: 6,
                    }}
                  >
                    Dados do Evento (Payload Técnico)
                  </Text>
                  <View
                    style={{
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      borderWidth: 1,
                      borderRadius: radius.sm,
                      padding: 16,
                    }}
                  >
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                    >
                      <Text
                        style={{
                          fontFamily: 'JetBrainsMono',
                          color: colors.foreground,
                          fontSize: 11,
                          lineHeight: 16,
                        }}
                      >
                        {selectedLog
                          ? JSON.stringify(selectedLog.payload, null, 2)
                          : ''}
                      </Text>
                    </ScrollView>
                  </View>
                </View>
              </View>
            </ScrollView>

            {/* Modal Actions */}
            <View className="flex-row gap-3">
              <Button
                title="Copiar Payload"
                variant="outline"
                icon={<Copy size={16} color={colors.foreground} />}
                style={{ flex: 1 }}
                onPress={handleCopyPayload}
              />
              <Button
                title="Exportar Log"
                icon={<Download size={16} color={colors.primaryForeground} />}
                style={{ flex: 1 }}
                onPress={handleExportLog}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}
