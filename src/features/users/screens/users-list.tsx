import { type RouteProp, useRoute } from '@react-navigation/native'
import { AlertCircle, Plus, Search, X } from 'lucide-react-native'
import { useCallback, useEffect, useMemo, useState } from 'react'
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
import { useAuth } from '@/features/auth/context/auth-context'
import { logTechnicalEvent } from '@/services/logger'
import { supabase } from '@/services/supabase'
import { useAppTheme } from '@/theme/provider'
import { CreateUserModal } from '../components/create-user-modal'
import { UserCard } from '../components/user-card'
import { UserDetailModal } from '../components/user-detail-modal'
import { UserEditModal } from '../components/user-edit-modal'
import { FILTER_TABS } from '../constants'
import type { FilterType, User } from '../types'

export function UsersListScreen() {
  const { colors, radius, getLetterSpacing } = useAppTheme()
  const route = useRoute<RouteProp<{ params: { userId?: string } }, 'params'>>()
  const { adminProfile } = useAuth()

  // State
  const [users, setUsers] = useState<User[]>([])
  const [searchText, setSearchText] = useState('')
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all')
  const [isLoading, setIsLoading] = useState(false)
  const [hasHandledRouteParam, setHasHandledRouteParam] = useState(false)

  // Modals Visibility and Selected User references
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [isDetailVisible, setIsDetailVisible] = useState(false)
  const [isEditVisible, setIsEditVisible] = useState(false)
  const [isCreateVisible, setIsCreateVisible] = useState(false)

  const fetchUsers = useCallback(async () => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from('lock_users')
        .select(`
          id,
          name,
          email,
          status,
          sync_status,
          created_at,
          created_by,
          administrators ( name ),
          rfid_credentials ( rfid_uid, status ),
          fingerprint_credentials ( fingerprint_index, fingerprint_name, status )
        `)
        .order('name', { ascending: true })

      if (error) throw error

      if (data) {
        const mapped = data.map((item: any) => {
          const credentials: ('rfid' | 'digital')[] = []
          let rfidUid: string | undefined
          let fingerprintIndex: number | undefined
          let fingerprintName: string | undefined

          const activeRfid = item.rfid_credentials?.find(
            (r: any) => r.status === 'active',
          )
          if (activeRfid) {
            credentials.push('rfid')
            rfidUid = activeRfid.rfid_uid
          }

          const activeFinger = item.fingerprint_credentials?.find(
            (f: any) => f.status === 'active',
          )
          if (activeFinger) {
            credentials.push('digital')
            fingerprintIndex = activeFinger.fingerprint_index
            fingerprintName = activeFinger.fingerprint_name
          }

          return {
            id: item.id,
            name: item.name,
            email: item.email || undefined,
            status: item.status,
            credentials,
            rfidUid,
            fingerprintIndex,
            fingerprintName,
            lastActivity: 'Nunca',
            syncStatus: item.sync_status,
            createdAt: item.created_at
              ? new Date(item.created_at).toLocaleDateString('pt-BR')
              : 'Sem data',
            createdBy: item.administrators?.name || 'Sistema',
          }
        })
        setUsers(mapped)
      }
    } catch (err: any) {
      console.error('Error fetching users:', err)
      Alert.alert('Erro', 'Não foi possível carregar os usuários.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // Reset route param handling when route param changes
  useEffect(() => {
    setHasHandledRouteParam(false)
  }, [route.params?.userId])

  // Auto-open detail if userId is passed in route params
  useEffect(() => {
    if (route.params?.userId && users.length > 0 && !hasHandledRouteParam) {
      const targetUser = users.find((u) => u.id === route.params.userId)
      if (targetUser) {
        setSelectedUser(targetUser)
        setIsDetailVisible(true)
        setHasHandledRouteParam(true)
      }
    }
  }, [route.params?.userId, users, hasHandledRouteParam])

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

  const handleToggleUserStatus = async (user: User) => {
    const newStatus: User['status'] =
      user.status === 'blocked' ? 'active' : 'blocked'
    const statusText = newStatus === 'blocked' ? 'bloqueado' : 'desbloqueado'

    try {
      const { error } = await supabase
        .from('lock_users')
        .update({ status: newStatus, sync_status: 'pending' })
        .eq('id', user.id)

      if (error) throw error

      // Insert command for ESP32
      await supabase.from('pending_commands').insert({
        type: 'block_user',
        target_user_id: user.id,
        status: 'pending',
        details: `${newStatus === 'blocked' ? 'Bloquear' : 'Desbloquear'} usuário ${user.name}`,
      })

      // Audit Log
      await logTechnicalEvent({
        type: 'edit_user',
        title: `Alteração de Status: ${user.name}`,
        description: `Status do usuário alterado para ${newStatus === 'blocked' ? 'bloqueado' : 'ativo'}.`,
        operatorId: adminProfile?.id,
        status: 'success',
        payload: { userId: user.id, status: newStatus },
      })

      Alert.alert('Sucesso', `Usuário ${statusText} com sucesso!`)
      fetchUsers()
      handleCloseDetail()
    } catch (err: any) {
      console.error('Error toggling user status:', err)

      // Audit Log failure
      await logTechnicalEvent({
        type: 'edit_user',
        title: `Falha ao Alterar Status: ${user.name}`,
        description: `Não foi possível alterar o status do usuário: ${err.message || err}`,
        operatorId: adminProfile?.id,
        status: 'failure',
        payload: { userId: user.id, error: err },
      })

      Alert.alert('Erro', 'Não foi possível alterar o status do usuário.')
    }
  }

  const handleSyncUser = async (user: User) => {
    try {
      const { error } = await supabase
        .from('lock_users')
        .update({ sync_status: 'synced' })
        .eq('id', user.id)

      if (error) throw error

      Alert.alert(
        'Sincronização',
        `Dados de ${user.name} sincronizados com a nuvem.`,
      )
      fetchUsers()
      handleCloseDetail()
    } catch (err: any) {
      console.error('Error syncing user:', err)
      Alert.alert('Erro', 'Não foi possível sincronizar o usuário.')
    }
  }

  const handleDeleteUser = (user: User) => {
    Alert.alert(
      'Excluir Usuário',
      `Tem certeza que deseja remover permanentemente ${user.name}? Esta ação não pode ser desfeita e revogará os acessos físicos.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              // Queue revoke commands for ESP32
              if (user.rfidUid) {
                await supabase.from('pending_commands').insert({
                  type: 'revoke_rfid',
                  target_user_id: user.id,
                  status: 'pending',
                  details: `Revogar RFID UID: ${user.rfidUid}`,
                })
              }

              if (user.fingerprintIndex !== undefined) {
                await supabase.from('pending_commands').insert({
                  type: 'revoke_finger',
                  target_user_id: user.id,
                  status: 'pending',
                  details: `Revogar Digital Index #${user.fingerprintIndex}`,
                })
              }

              // Deletar usuário no Supabase
              const { error } = await supabase
                .from('lock_users')
                .delete()
                .eq('id', user.id)

              if (error) throw error

              // Audit Log
              await logTechnicalEvent({
                type: 'revoke_credential',
                title: `Usuário Excluído: ${user.name}`,
                description: `Usuário e suas credenciais físicas vinculadas foram removidos do sistema.`,
                operatorId: adminProfile?.id,
                status: 'success',
                payload: {
                  userId: user.id,
                  name: user.name,
                  rfidUid: user.rfidUid,
                  fingerprintIndex: user.fingerprintIndex,
                },
              })

              Alert.alert('Sucesso', 'Usuário removido com sucesso.')
              fetchUsers()
              handleCloseDetail()
            } catch (err: any) {
              console.error('Error deleting user:', err)

              // Audit Log failure
              await logTechnicalEvent({
                type: 'revoke_credential',
                title: `Falha ao Excluir Usuário: ${user.name}`,
                description: `Erro ao remover usuário e suas credenciais: ${err.message || err}`,
                operatorId: adminProfile?.id,
                status: 'failure',
                payload: { userId: user.id, error: err },
              })

              Alert.alert('Erro', 'Não foi possível remover o usuário.')
            }
          },
        },
      ],
    )
  }

  const handleOpenEdit = () => {
    setIsEditVisible(true)
  }

  const handleSaveEdit = async (name: string, email: string) => {
    if (selectedUser) {
      try {
        const { error } = await supabase
          .from('lock_users')
          .update({
            name,
            email: email || null,
            sync_status: 'pending',
          })
          .eq('id', selectedUser.id)

        if (error) throw error

        // Audit Log
        await logTechnicalEvent({
          type: 'edit_user',
          title: `Edição de Usuário: ${name}`,
          description: `Perfil do usuário atualizado por ${adminProfile?.name || 'Administrador'}.`,
          operatorId: adminProfile?.id,
          status: 'success',
          payload: { userId: selectedUser.id, name, email },
        })

        setIsEditVisible(false)
        fetchUsers()
        // Update local detail reference
        setSelectedUser((prev) =>
          prev
            ? {
                ...prev,
                name,
                email: email || undefined,
                syncStatus: 'pending',
              }
            : null,
        )
        Alert.alert('Sucesso', 'Informações atualizadas!')
      } catch (err: any) {
        console.error('Error updating user:', err)

        // Audit Log failure
        await logTechnicalEvent({
          type: 'edit_user',
          title: `Falha na Edição: ${name}`,
          description: `Erro ao atualizar dados do usuário: ${err.message || err}`,
          operatorId: adminProfile?.id,
          status: 'failure',
          payload: { userId: selectedUser.id, name, email, error: err },
        })

        Alert.alert('Erro', 'Não foi possível atualizar o usuário.')
      }
    }
  }

  const startCreateWizard = () => {
    setIsCreateVisible(true)
  }

  const handleFinishCreate = async (data: {
    name: string
    email?: string
    credentials: ('rfid' | 'digital')[]
    rfidUid?: string
    fingerprintIndex?: number
    fingerprintName?: string
  }) => {
    try {
      const { data: newUserRow, error: userError } = await supabase
        .from('lock_users')
        .insert({
          name: data.name,
          email: data.email || null,
          status: data.credentials.length > 0 ? 'active' : 'pending',
          sync_status: 'pending',
          created_by: adminProfile?.id || null,
        })
        .select()
        .single()

      if (userError) throw userError

      if (data.rfidUid) {
        const { error: rfidError } = await supabase
          .from('rfid_credentials')
          .insert({
            user_id: newUserRow.id,
            rfid_uid: data.rfidUid,
            status: 'active',
            sync_status: 'pending',
          })
        if (rfidError) throw rfidError
      }

      if (data.fingerprintIndex !== undefined) {
        const { error: fingerError } = await supabase
          .from('fingerprint_credentials')
          .insert({
            user_id: newUserRow.id,
            fingerprint_index: data.fingerprintIndex,
            fingerprint_name: data.fingerprintName || 'Digital',
            status: 'active',
            sync_status: 'pending',
          })
        if (fingerError) throw fingerError
      }

      // Audit Log
      await logTechnicalEvent({
        type: 'create_user',
        title: `Novo Usuário: ${data.name}`,
        description: `Usuário cadastrado com sucesso com as credenciais: ${data.credentials.join(', ')}.`,
        operatorId: adminProfile?.id,
        status: 'success',
        payload: {
          userId: newUserRow.id,
          name: data.name,
          credentials: data.credentials,
          rfidUid: data.rfidUid,
          fingerprintIndex: data.fingerprintIndex,
        },
      })

      setIsCreateVisible(false)
      Alert.alert('Sucesso', 'Novo usuário criado com sucesso!')
      fetchUsers()
    } catch (err: any) {
      console.error('Error creating user:', err)

      // Audit Log failure
      await logTechnicalEvent({
        type: 'create_user',
        title: `Falha no Cadastro: ${data.name}`,
        description: `Erro ao salvar novo usuário no banco: ${err.message || err}`,
        operatorId: adminProfile?.id,
        status: 'failure',
        payload: { data, error: err },
      })

      Alert.alert('Erro', 'Ocorreu um erro ao cadastrar o usuário.')
    }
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
        onRefresh={fetchUsers}
        refreshing={isLoading}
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
