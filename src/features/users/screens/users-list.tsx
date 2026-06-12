import { type RouteProp, useRoute } from '@react-navigation/native'
import { AlertCircle, Plus, Search, X } from 'lucide-react-native'
import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  FlatList,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CustomHeader } from '@/components/ui/custom-header'
import { Input } from '@/components/ui/input'
import { useAppTheme } from '@/theme/provider'
import { CreateUserModal } from '../components/create-user-modal'
import { UserCard } from '../components/user-card'
import { UserDetailModal } from '../components/user-detail-modal'
import { UserEditModal } from '../components/user-edit-modal'
import { FILTER_TABS, INITIAL_USERS } from '../constants'
import type { FilterType, User } from '../types'

export function UsersListScreen() {
  const { colors, radius, getLetterSpacing } = useAppTheme()
  const route = useRoute<RouteProp<{ params: { userId?: string } }, 'params'>>()

  // State
  const [users, setUsers] = useState<User[]>(INITIAL_USERS)
  const [searchText, setSearchText] = useState('')
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all')

  // Modals Visibility and Selected User references
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [isDetailVisible, setIsDetailVisible] = useState(false)
  const [isEditVisible, setIsEditVisible] = useState(false)
  const [isCreateVisible, setIsCreateVisible] = useState(false)

  // Auto-open detail if userId is passed in route params
  useEffect(() => {
    if (route.params?.userId) {
      const targetUser = users.find((u) => u.id === route.params.userId)
      if (targetUser) {
        setSelectedUser(targetUser)
        setIsDetailVisible(true)
      }
    }
  }, [route.params?.userId, users])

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
    const newStatus: User['status'] =
      user.status === 'blocked' ? 'active' : 'blocked'
    const statusText = newStatus === 'blocked' ? 'bloqueado' : 'desbloqueado'

    setUsers((prev) =>
      prev.map((u) =>
        u.id === user.id
          ? { ...u, status: newStatus, syncStatus: 'pending' as const }
          : u,
      ),
    )

    Alert.alert('Sucesso', `Usuário ${statusText} com sucesso!`)
    handleCloseDetail()
  }

  const handleSyncUser = (user: User) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === user.id ? { ...u, syncStatus: 'synced' as const } : u,
      ),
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

  const handleOpenEdit = () => {
    setIsEditVisible(true)
  }

  const handleSaveEdit = (name: string, email: string) => {
    if (selectedUser) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === selectedUser.id
            ? {
                ...u,
                name,
                email: email || undefined,
                syncStatus: 'pending' as const,
              }
            : u,
        ),
      )
      setIsEditVisible(false)
      // Update local detailed view
      setSelectedUser((prev) =>
        prev
          ? {
              ...prev,
              name,
              email: email || undefined,
              syncStatus: 'pending' as const,
            }
          : null,
      )
      Alert.alert('Sucesso', 'Informações atualizadas!')
    }
  }

  const startCreateWizard = () => {
    setIsCreateVisible(true)
  }

  const handleFinishCreate = (data: {
    name: string
    email?: string
    credentials: ('rfid' | 'digital')[]
    rfidUid?: string
    fingerprintIndex?: number
    fingerprintName?: string
  }) => {
    const newId = `USR-0${users.length + 1}`
    const newUserObj: User = {
      id: newId,
      name: data.name,
      email: data.email,
      status: data.credentials.length > 0 ? 'active' : 'pending',
      credentials: data.credentials,
      rfidUid: data.rfidUid,
      fingerprintIndex: data.fingerprintIndex,
      fingerprintName: data.fingerprintName,
      lastActivity: 'Nunca',
      syncStatus: 'pending' as const,
      createdAt: new Date().toLocaleDateString('pt-BR'),
      createdBy: 'Admin Atual',
    }

    setUsers((prev) => [...prev, newUserObj])
    setIsCreateVisible(false)
    Alert.alert('Sucesso', 'Novo usuário criado com sucesso!')
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <CustomHeader />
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
        <Input
          icon={Search}
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Buscar por nome ou código..."
          autoCapitalize="none"
          autoCorrect={false}
          containerStyle={{ marginTop: 16 }}
          rightElement={
            searchText ? (
              <TouchableOpacity onPress={() => setSearchText('')} hitSlop={8}>
                <X size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            ) : null
          }
        />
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
          {FILTER_TABS.map((tab) => {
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
        renderItem={({ item }) => (
          <UserCard user={item} onPress={handleOpenDetail} />
        )}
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
      <UserDetailModal
        visible={isDetailVisible}
        user={selectedUser}
        onClose={handleCloseDetail}
        onEdit={handleOpenEdit}
        onToggleStatus={handleToggleUserStatus}
        onSync={handleSyncUser}
        onDelete={handleDeleteUser}
      />

      {/* -------------------- EDIT DIALOG MODAL -------------------- */}
      <UserEditModal
        visible={isEditVisible}
        user={selectedUser}
        onClose={() => setIsEditVisible(false)}
        onSave={handleSaveEdit}
      />

      {/* -------------------- CREATE WIZARD MODAL -------------------- */}
      <CreateUserModal
        visible={isCreateVisible}
        onClose={() => setIsCreateVisible(false)}
        onSave={handleFinishCreate}
      />
    </SafeAreaView>
  )
}
