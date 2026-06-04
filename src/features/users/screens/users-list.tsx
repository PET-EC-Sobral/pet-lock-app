import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  CloudLightning,
  CreditCard,
  Edit2,
  Fingerprint,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserMinus,
  X,
} from 'lucide-react-native'
import { useMemo, useState } from 'react'
import {
  Alert,
  FlatList,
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
import { useAppTheme } from '@/theme/provider'

// Types based on design.md
export type UserStatus = 'active' | 'pending' | 'blocked'
export type SyncStatus = 'synced' | 'pending' | 'error'

export interface User {
  id: string
  name: string
  email?: string
  status: UserStatus
  credentials: ('rfid' | 'digital')[]
  rfidUid?: string
  fingerprintIndex?: number
  fingerprintName?: string
  lastActivity: string
  syncStatus: SyncStatus
  createdAt: string
  createdBy: string
}

// Initial mock data
const INITIAL_USERS: User[] = [
  {
    id: 'USR-001',
    name: 'Ana Silva',
    email: 'ana.silva@empresa.com',
    status: 'active',
    credentials: ['rfid', 'digital'],
    rfidUid: 'A1:B2:C3:D4',
    fingerprintIndex: 3,
    fingerprintName: 'Indicador Esquerdo',
    lastActivity: 'Hoje, 14:32',
    syncStatus: 'synced',
    createdAt: '12/01/2026',
    createdBy: 'Admin Carlos',
  },
  {
    id: 'USR-002',
    name: 'Bruno Souza',
    email: 'bruno.souza@empresa.com',
    status: 'pending',
    credentials: ['rfid'],
    rfidUid: 'E5:F6:G7:H8',
    lastActivity: 'Nunca',
    syncStatus: 'pending',
    createdAt: '03/06/2026',
    createdBy: 'Admin Carlos',
  },
  {
    id: 'USR-003',
    name: 'Carla Costa',
    email: 'carla.costa@empresa.com',
    status: 'blocked',
    credentials: ['digital'],
    fingerprintIndex: 6,
    fingerprintName: 'Indicador Direito',
    lastActivity: 'Ontem, 18:15',
    syncStatus: 'synced',
    createdAt: '22/02/2026',
    createdBy: 'Admin Carlos',
  },
  {
    id: 'USR-004',
    name: 'Diego Oliveira',
    email: 'diego.oliveira@empresa.com',
    status: 'active',
    credentials: ['rfid'],
    rfidUid: '99:88:77:66',
    lastActivity: '02 Jun, 09:10',
    syncStatus: 'error',
    createdAt: '15/04/2026',
    createdBy: 'Admin Carlos',
  },
  {
    id: 'USR-005',
    name: 'Elisa Santos',
    email: 'elisa.santos@empresa.com',
    status: 'active',
    credentials: [],
    lastActivity: 'Nunca',
    syncStatus: 'synced',
    createdAt: '01/06/2026',
    createdBy: 'Admin Carlos',
  },
]

type FilterType =
  | 'all'
  | 'active'
  | 'pending'
  | 'blocked'
  | 'no_rfid'
  | 'no_digital'
  | 'sync_error'

const CREDENTIAL_OPTIONS = [
  {
    key: 'rfid',
    label: 'Apenas Cartão RFID',
    desc: 'Usuário abre a fechadura aproximando o tag RFID físico.',
  },
  {
    key: 'digital',
    label: 'Apenas Digital (Biometria)',
    desc: 'Usuário aproxima a digital no sensor local do ESP32.',
  },
  {
    key: 'both',
    label: 'Ambos (RFID + Digital)',
    desc: 'Garante flexibilidade utilizando biometria ou cartão RFID.',
  },
] as const

export function UsersListScreen() {
  const { colors, radius, getLetterSpacing } = useAppTheme()

  // State
  const [users, setUsers] = useState<User[]>(INITIAL_USERS)
  const [searchText, setSearchText] = useState('')
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all')

  // Selection and Details Sheet state
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [isDetailVisible, setIsDetailVisible] = useState(false)
  const [isEditVisible, setIsEditVisible] = useState(false)

  // Create User Wizard state
  const [isCreateVisible, setIsCreateVisible] = useState(false)
  const [wizardStep, setWizardStep] = useState(1)
  const [newUserName, setNewUserName] = useState('')
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserCredChoice, setNewUserCredChoice] = useState<
    'rfid' | 'digital' | 'both'
  >('both')
  const [bleProgress, setBleProgress] = useState(0)
  const [bleStatus, setBleStatus] = useState<string>('')
  const [registeredRfid, setRegisteredRfid] = useState<string | null>(null)
  const [registeredFinger, setRegisteredFinger] = useState<{
    index: number
    name: string
  } | null>(null)

  // Form states for Editing
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')

  // Mapeamento amigável para dedos (design.md)
  const fingerprintMap = [
    'Mindinho Esquerdo',
    'Anelar Esquerdo',
    'Médio Esquerdo',
    'Indicador Esquerdo',
    'Polegar Esquerdo',
    'Polegar Direito',
    'Indicador Direito',
    'Médio Direito',
    'Anelar Direito',
    'Mindinho Direito',
  ]

  // Filtering Logic
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      // Search text match (name or id)
      const matchesSearch =
        user.name.toLowerCase().includes(searchText.toLowerCase()) ||
        user.id.toLowerCase().includes(searchText.toLowerCase())

      if (!matchesSearch) return false

      // Filter category match
      switch (selectedFilter) {
        case 'active':
          return user.status === 'active'
        case 'pending':
          return user.status === 'pending'
        case 'blocked':
          return user.status === 'blocked'
        case 'no_rfid':
          return !user.credentials.includes('rfid')
        case 'no_digital':
          return !user.credentials.includes('digital')
        case 'sync_error':
          return user.syncStatus === 'error'
        default:
          return true
      }
    })
  }, [users, searchText, selectedFilter])

  // Count totals
  const totalCount = users.length

  // Filter list data
  const filterTabs: { type: FilterType; label: string }[] = [
    { type: 'all', label: 'Todos' },
    { type: 'active', label: 'Ativos' },
    { type: 'pending', label: 'Pendentes' },
    { type: 'blocked', label: 'Bloqueados' },
    { type: 'no_rfid', label: 'Sem RFID' },
    { type: 'no_digital', label: 'Sem Digital' },
    { type: 'sync_error', label: 'Erro Sync' },
  ]

  // Actions
  const handleOpenDetail = (user: User) => {
    setSelectedUser(user)
    setIsDetailVisible(true)
  }

  const handleCloseDetail = () => {
    setIsDetailVisible(false)
    setSelectedUser(null)
  }

  const handleToggleUserStatus = (user: User) => {
    const newStatus: UserStatus =
      user.status === 'blocked' ? 'active' : 'blocked'
    const statusText = newStatus === 'blocked' ? 'bloqueado' : 'desbloqueado'

    setUsers((prev) =>
      prev.map((u) =>
        u.id === user.id
          ? { ...u, status: newStatus, syncStatus: 'pending' }
          : u,
      ),
    )

    Alert.alert('Sucesso', `Usuário ${statusText} com sucesso!`)
    handleCloseDetail()
  }

  const handleSyncUser = (user: User) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, syncStatus: 'synced' } : u)),
    )
    Alert.alert(
      'Sincronização',
      `Dados de ${user.name} sincronizados com a nuvem.`,
    )
    handleCloseDetail()
  }

  const handleDeleteUser = (user: User) => {
    Alert.alert(
      'Excluir Usuário',
      `Tem certeza que deseja remover permanentemente ${user.name}? Esta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            setUsers((prev) => prev.filter((u) => u.id !== user.id))
            Alert.alert('Sucesso', 'Usuário removido da aplicação.')
            handleCloseDetail()
          },
        },
      ],
    )
  }

  const handleOpenEdit = (user: User) => {
    setEditName(user.name)
    setEditEmail(user.email || '')
    setIsEditVisible(true)
  }

  const handleSaveEdit = () => {
    if (!editName.trim()) {
      Alert.alert('Erro', 'O nome do usuário não pode estar vazio.')
      return
    }
    if (selectedUser) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === selectedUser.id
            ? { ...u, name: editName, email: editEmail, syncStatus: 'pending' }
            : u,
        ),
      )
      setIsEditVisible(false)
      // Update local detailed view
      setSelectedUser((prev) =>
        prev
          ? { ...prev, name: editName, email: editEmail, syncStatus: 'pending' }
          : null,
      )
      Alert.alert('Sucesso', 'Informações atualizadas!')
    }
  }

  // Create User Wizard Simulation
  const startCreateWizard = () => {
    setWizardStep(1)
    setNewUserName('')
    setNewUserEmail('')
    setNewUserCredChoice('both')
    setBleProgress(0)
    setBleStatus('')
    setRegisteredRfid(null)
    setRegisteredFinger(null)
    setIsCreateVisible(true)
  }

  const runBleSimulation = () => {
    setWizardStep(3)
    setBleProgress(0)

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
        if (progress === 75) setBleStatus('Capturando segunda leitura (75%)...')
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

  const handleFinishCreate = () => {
    const credList: ('rfid' | 'digital')[] = []
    if (registeredRfid) credList.push('rfid')
    if (registeredFinger) credList.push('digital')

    const newId = `USR-0${users.length + 1}`
    const newUserObj: User = {
      id: newId,
      name: newUserName,
      email: newUserEmail || undefined,
      status:
        newUserCredChoice === 'both' ||
        (newUserCredChoice === 'rfid' && registeredRfid) ||
        (newUserCredChoice === 'digital' && registeredFinger)
          ? 'active'
          : 'pending',
      credentials: credList,
      rfidUid: registeredRfid || undefined,
      fingerprintIndex: registeredFinger?.index,
      fingerprintName: registeredFinger?.name,
      lastActivity: 'Nunca',
      syncStatus: 'pending',
      createdAt: new Date().toLocaleDateString('pt-BR'),
      createdBy: 'Admin Atual',
    }

    setUsers((prev) => [...prev, newUserObj])
    setIsCreateVisible(false)
    Alert.alert('Sucesso', 'Novo usuário criado com sucesso!')
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {/* HEADER SECTION */}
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
                fontFamily: 'DMSans_700Bold',
                color: colors.foreground,
                fontSize: 28,
                letterSpacing: getLetterSpacing(28, 'tight'),
              }}
            >
              Usuários
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.mutedForeground,
                fontSize: 14,
                marginTop: 2,
              }}
            >
              {totalCount} {totalCount === 1 ? 'cadastrado' : 'cadastrados'} no
              total
            </Text>
          </View>
        </View>

        {/* SEARCH BAR */}
        <View
          style={{
            borderColor: colors.border,
            backgroundColor: `${colors.muted}40`,
          }}
          className="flex-row items-center border rounded-2xl px-4 h-12 mt-4"
        >
          <Search size={18} color={colors.mutedForeground} className="mr-2" />
          <Input
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Buscar por nome ou código..."
            autoCapitalize="none"
            style={{
              height: 48,
              fontSize: 14,
              fontFamily: 'DMSans_400Regular',
            }}
            containerStyle={{ flex: 1 }}
          />
          {searchText ? (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <X size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* FILTER TABS */}
      <View style={{ height: 50, marginVertical: 10 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 24,
            alignItems: 'center',
          }}
        >
          {filterTabs.map((tab) => {
            const isActive = selectedFilter === tab.type
            return (
              <TouchableOpacity
                key={tab.type}
                onPress={() => setSelectedFilter(tab.type)}
                style={{
                  backgroundColor: isActive ? colors.primary : colors.card,
                  borderColor: isActive ? colors.primary : colors.border,
                  borderWidth: 1,
                  borderRadius: radius.xl,
                  paddingHorizontal: 16,
                  paddingVertical: 8,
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
                    fontSize: 13,
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {/* USERS LIST */}
      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: 100, // space for FAB and tabbar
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
              Nenhum usuário encontrado
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.mutedForeground,
                fontSize: 14,
                textAlign: 'center',
                marginTop: 6,
                paddingHorizontal: 20,
              }}
            >
              Experimente alterar os filtros ou refinar os termos da sua
              pesquisa.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          // Status styling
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
                return { label: 'PENDENTE', color: '#eab308', bg: '#fef9c3' } // Gold/yellow for pending
            }
          }

          const statusDetails = getStatusDetails(item.status)

          return (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleOpenDetail(item)}
              style={{
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.base,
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
                    {item.name}
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'JetBrainsMono',
                      color: colors.mutedForeground,
                      fontSize: 11,
                      marginTop: 2,
                    }}
                  >
                    {item.id}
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
                <View className="flex-row items-center">
                  <CreditCard
                    size={14}
                    color={
                      item.credentials.includes('rfid')
                        ? colors.primary
                        : colors.mutedForeground
                    }
                    className="mr-1.5"
                  />
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: item.credentials.includes('rfid')
                        ? colors.foreground
                        : colors.mutedForeground,
                      fontSize: 12,
                    }}
                  >
                    RFID
                  </Text>
                </View>

                {/* Fingerprint badge info */}
                <View className="flex-row items-center">
                  <Fingerprint
                    size={14}
                    color={
                      item.credentials.includes('digital')
                        ? colors.primary
                        : colors.mutedForeground
                    }
                    className="mr-1.5"
                  />
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: item.credentials.includes('digital')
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
                  Última ativ.: {item.lastActivity}
                </Text>

                {/* Cloud Sync indicator */}
                <View className="flex-row items-center">
                  {item.syncStatus === 'synced' ? (
                    <CheckCircle2
                      size={13}
                      color={colors.primary}
                      className="mr-1"
                    />
                  ) : item.syncStatus === 'error' ? (
                    <CloudLightning
                      size={13}
                      color={colors.destructive}
                      className="mr-1"
                    />
                  ) : (
                    <RefreshCw
                      size={12}
                      color="#eab308"
                      className="mr-1 animate-spin"
                    />
                  )}
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color:
                        item.syncStatus === 'synced'
                          ? colors.primary
                          : item.syncStatus === 'error'
                            ? colors.destructive
                            : '#eab308',
                      fontSize: 11,
                    }}
                  >
                    {item.syncStatus === 'synced'
                      ? 'Sincronizado'
                      : item.syncStatus === 'error'
                        ? 'Erro'
                        : 'Pendente'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )
        }}
      />

      {/* FAB: NOVO USUÁRIO */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={startCreateWizard}
        style={{
          position: 'absolute',
          bottom: 110, // right above bottom tab bar
          right: 24,
          backgroundColor: colors.primary,
          width: 60,
          height: 60,
          borderRadius: 30,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: colors.primary,
        }}
      >
        <Plus size={28} color={colors.primaryForeground} />
      </TouchableOpacity>

      {/* -------------------- DETAIL MODAL -------------------- */}
      {selectedUser && (
        <Modal
          visible={isDetailVisible}
          animationType="slide"
          transparent
          onRequestClose={handleCloseDetail}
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
                    {selectedUser.name}
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'JetBrainsMono',
                      color: colors.mutedForeground,
                      fontSize: 12,
                      marginTop: 2,
                    }}
                  >
                    ID: {selectedUser.id}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={handleCloseDetail}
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
                    borderRadius: radius.base,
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
                  <View className="flex-row items-center mb-3">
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
                        {selectedUser.email || 'Não informado'}
                      </Text>
                    </View>
                  </View>

                  {/* Created At row */}
                  <View className="flex-row items-center">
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
                        {selectedUser.createdAt} por {selectedUser.createdBy}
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
                    borderRadius: radius.base,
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
                    <View className="flex-row items-center">
                      <CreditCard
                        size={18}
                        color={
                          selectedUser.credentials.includes('rfid')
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
                          {selectedUser.rfidUid
                            ? `UID: ${selectedUser.rfidUid}`
                            : 'Não cadastrado'}
                        </Text>
                      </View>
                    </View>
                    {!selectedUser.credentials.includes('rfid') && (
                      <TouchableOpacity
                        style={{
                          backgroundColor: `${colors.primary}15`,
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: radius.sm,
                        }}
                        onPress={() =>
                          Alert.alert(
                            'Cadastro Presencial',
                            'Conecte-se à fechadura por BLE para cadastrar o cartão RFID.',
                          )
                        }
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
                    <View className="flex-row items-center">
                      <Fingerprint
                        size={18}
                        color={
                          selectedUser.credentials.includes('digital')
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
                          {selectedUser.fingerprintIndex !== undefined
                            ? `Dedo: ${selectedUser.fingerprintName || fingerprintMap[selectedUser.fingerprintIndex]} (Index: ${selectedUser.fingerprintIndex})`
                            : 'Não cadastrado'}
                        </Text>
                      </View>
                    </View>
                    {!selectedUser.credentials.includes('digital') && (
                      <TouchableOpacity
                        style={{
                          backgroundColor: `${colors.primary}15`,
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: radius.sm,
                        }}
                        onPress={() =>
                          Alert.alert(
                            'Cadastro Presencial',
                            'Conecte-se à fechadura por BLE para cadastrar a biometria.',
                          )
                        }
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
                    onPress={() => {
                      handleOpenEdit(selectedUser)
                    }}
                  />

                  {selectedUser.syncStatus === 'error' && (
                    <Button
                      title="Sincronizar com Nuvem"
                      variant="outline"
                      icon={<RefreshCw size={16} color={colors.foreground} />}
                      onPress={() => handleSyncUser(selectedUser)}
                    />
                  )}

                  <Button
                    title={
                      selectedUser.status === 'blocked'
                        ? 'Reativar Acesso'
                        : 'Revogar Acesso'
                    }
                    variant={
                      selectedUser.status === 'blocked' ? 'primary' : 'outline'
                    }
                    icon={
                      <UserMinus
                        size={16}
                        color={
                          selectedUser.status === 'blocked'
                            ? colors.primaryForeground
                            : colors.destructive
                        }
                      />
                    }
                    textStyle={{
                      color:
                        selectedUser.status === 'blocked'
                          ? colors.primaryForeground
                          : colors.destructive,
                    }}
                    onPress={() => handleToggleUserStatus(selectedUser)}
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
                    onPress={() => handleDeleteUser(selectedUser)}
                  />
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* -------------------- EDIT DIALOG MODAL -------------------- */}
      {selectedUser && (
        <Modal
          visible={isEditVisible}
          animationType="fade"
          transparent
          onRequestClose={() => setIsEditVisible(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.6)',
              justifyContent: 'center',
              padding: 24,
            }}
          >
            <View
              style={{
                backgroundColor: colors.background,
                borderRadius: radius.base,
                padding: 24,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 18,
                  marginBottom: 16,
                }}
              >
                Editar Informações
              </Text>

              <View style={{ gap: 16, marginBottom: 24 }}>
                <Input
                  label="Nome Completo"
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Nome do usuário"
                  autoCorrect={false}
                />

                <Input
                  label="E-mail (Opcional)"
                  value={editEmail}
                  onChangeText={setEditEmail}
                  placeholder="exemplo@empresa.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View className="flex-row gap-3">
                <Button
                  title="Cancelar"
                  variant="outline"
                  style={{ flex: 1 }}
                  onPress={() => setIsEditVisible(false)}
                />
                <Button
                  title="Salvar"
                  style={{ flex: 1 }}
                  onPress={handleSaveEdit}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* -------------------- CREATE WIZARD MODAL -------------------- */}
      <Modal
        visible={isCreateVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setIsCreateVisible(false)}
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
                justifyContent: 'between',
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
              <TouchableOpacity onPress={() => setIsCreateVisible(false)}>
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
              <View style={{ padding: 24, flex: 1, justifyContent: 'between' }}>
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
                            borderRadius: radius.base,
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
                    borderRadius: radius.base,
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
              <View style={{ padding: 24, flex: 1, justifyContent: 'between' }}>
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
                      borderRadius: radius.base,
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
                          color: '#eab308',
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
    </SafeAreaView>
  )
}
