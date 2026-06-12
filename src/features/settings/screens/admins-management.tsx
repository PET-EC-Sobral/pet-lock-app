import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  Edit2,
  Mail,
  Plus,
  Power,
  Search,
  Trash2,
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

export interface Admin {
  id: string
  name: string
  login: string
  email: string
  role: 'SUPER_ADMIN' | 'ADMIN'
  status: 'active' | 'inactive'
  createdAt: string
  lastAccess: string
}

const INITIAL_ADMINS: Admin[] = [
  {
    id: 'ADM-001',
    name: 'Lucas Furtado',
    login: 'lucas.furtado',
    email: 'lucas.furtado@petlock.com.br',
    role: 'SUPER_ADMIN',
    status: 'active',
    createdAt: '12/01/2026',
    lastAccess: 'Hoje, 14:32',
  },
  {
    id: 'ADM-002',
    name: 'Mariana Silva',
    login: 'mariana.silva',
    email: 'mariana.silva@petlock.com.br',
    role: 'ADMIN',
    status: 'active',
    createdAt: '18/02/2026',
    lastAccess: 'Ontem, 17:15',
  },
  {
    id: 'ADM-003',
    name: 'Gabriel Santos',
    login: 'gabriel.santos',
    email: 'gabriel.santos@petlock.com.br',
    role: 'ADMIN',
    status: 'inactive',
    createdAt: '05/03/2026',
    lastAccess: '10 Mai, 11:20',
  },
]

type FilterType = 'all' | 'active' | 'inactive' | 'super_admin' | 'admin'

interface FilterTab {
  type: FilterType
  label: string
}

const FILTER_TABS: FilterTab[] = [
  { type: 'all', label: 'Todos' },
  { type: 'active', label: 'Ativos' },
  { type: 'inactive', label: 'Inativos' },
  { type: 'super_admin', label: 'Super Admins' },
  { type: 'admin', label: 'Admins' },
]

export function AdminsManagementScreen() {
  const { colors, radius, shadows } = useAppTheme()
  // biome-ignore lint/suspicious/noExplicitAny: navigation uses standard RN stack navigator
  const navigation = useNavigation<NativeStackNavigationProp<any>>()

  // Current logged in administrator (Lucas Furtado)
  const CURRENT_ADMIN_EMAIL = 'lucas.furtado@petlock.com.br'

  // State
  const [admins, setAdmins] = useState<Admin[]>(INITIAL_ADMINS)
  const [searchText, setSearchText] = useState('')
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all')

  // Modal control
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null)

  // Form fields
  const [formName, setFormName] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formLogin, setFormLogin] = useState('')
  const [formRole, setFormRole] = useState<'SUPER_ADMIN' | 'ADMIN'>('ADMIN')

  const handleGoBack = () => {
    navigation.goBack()
  }

  // Filtering Logic
  const filteredAdmins = useMemo(() => {
    return admins.filter((admin) => {
      const matchesSearch =
        admin.name.toLowerCase().includes(searchText.toLowerCase()) ||
        admin.email.toLowerCase().includes(searchText.toLowerCase()) ||
        admin.login.toLowerCase().includes(searchText.toLowerCase())

      if (!matchesSearch) return false

      switch (selectedFilter) {
        case 'active':
          return admin.status === 'active'
        case 'inactive':
          return admin.status === 'inactive'
        case 'super_admin':
          return admin.role === 'SUPER_ADMIN'
        case 'admin':
          return admin.role === 'ADMIN'
        default:
          return true
      }
    })
  }, [admins, searchText, selectedFilter])

  // Open creation modal
  const handleOpenCreate = () => {
    setEditingAdmin(null)
    setFormName('')
    setFormEmail('')
    setFormLogin('')
    setFormRole('ADMIN')
    setIsModalOpen(true)
  }

  // Open edit modal
  const handleOpenEdit = (admin: Admin) => {
    setEditingAdmin(admin)
    setFormName(admin.name)
    setFormEmail(admin.email)
    setFormLogin(admin.login)
    setFormRole(admin.role)
    setIsModalOpen(true)
  }

  // Save creation/edition
  const handleSaveAdmin = () => {
    if (!formName.trim() || !formEmail.trim() || !formLogin.trim()) {
      Alert.alert('Erro de Validação', 'Por favor, preencha todos os campos.')
      return
    }

    // Basic email format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formEmail.trim())) {
      Alert.alert('Erro de Validação', 'Por favor, insira um e-mail válido.')
      return
    }

    if (editingAdmin) {
      // Edit mode
      setAdmins((prev) =>
        prev.map((adm) =>
          adm.id === editingAdmin.id
            ? {
                ...adm,
                name: formName.trim(),
                email: formEmail.trim().toLowerCase(),
                login: formLogin.trim().toLowerCase(),
                role: formRole,
              }
            : adm,
        ),
      )
      Alert.alert('Sucesso', 'Administrador atualizado com sucesso.')
    } else {
      // Create mode
      const newId = `ADM-0${admins.length + 1}`
      const newAdmin: Admin = {
        id: newId,
        name: formName.trim(),
        login: formLogin.trim().toLowerCase(),
        email: formEmail.trim().toLowerCase(),
        role: formRole,
        status: 'active',
        createdAt: new Date().toLocaleDateString('pt-BR'),
        lastAccess: 'Nunca',
      }
      setAdmins((prev) => [...prev, newAdmin])
      Alert.alert('Sucesso', 'Novo administrador cadastrado com sucesso.')
    }

    setIsModalOpen(false)
  }

  // Toggle status (Active/Inactive)
  const handleToggleStatus = (admin: Admin) => {
    if (admin.email === CURRENT_ADMIN_EMAIL) {
      Alert.alert(
        'Ação Bloqueada',
        'Você não pode desativar seu próprio acesso administrativo.',
      )
      return
    }

    const nextStatus = admin.status === 'active' ? 'inactive' : 'active'
    const actionText = nextStatus === 'active' ? 'ativar' : 'desativar'

    Alert.alert(
      `${nextStatus === 'active' ? 'Ativar' : 'Desativar'} Acesso`,
      `Tem certeza que deseja ${actionText} o administrador ${admin.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: nextStatus === 'active' ? 'Ativar' : 'Desativar',
          style: nextStatus === 'inactive' ? 'destructive' : 'default',
          onPress: () => {
            setAdmins((prev) =>
              prev.map((adm) =>
                adm.id === admin.id ? { ...adm, status: nextStatus } : adm,
              ),
            )
            Alert.alert(
              'Sucesso',
              `O administrador foi ${
                nextStatus === 'active' ? 'ativado' : 'desativado'
              } com sucesso.`,
            )
          },
        },
      ],
    )
  }

  // Delete administrator
  const handleDeleteAdmin = (admin: Admin) => {
    if (admin.email === CURRENT_ADMIN_EMAIL) {
      Alert.alert(
        'Ação Bloqueada',
        'Você não pode excluir a sua própria conta administrativa.',
      )
      return
    }

    Alert.alert(
      'Remover Administrador',
      `Esta ação é irreversível. Tem certeza de que deseja remover permanentemente o administrador ${admin.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            setAdmins((prev) => prev.filter((adm) => adm.id !== admin.id))
            Alert.alert(
              'Removido',
              'O administrador foi removido permanentemente do sistema.',
            )
          },
        },
      ],
    )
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
            Gestão de Administradores
          </Text>
          <Text
            style={{
              fontFamily: 'DMSans_400Regular',
              color: colors.mutedForeground,
              fontSize: 12,
              marginTop: 2,
            }}
          >
            {admins.length}{' '}
            {admins.length === 1
              ? 'administrador cadastrado'
              : 'administradores cadastrados'}
          </Text>
        </View>
      </View>

      {/* Search Bar */}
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
          placeholder="Buscar por nome, login ou e-mail..."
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

      {/* Filter Tabs */}
      <View style={{ height: 46, marginVertical: 8 }}>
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

      {/* List */}
      <FlatList
        data={filteredAdmins}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 8,
          paddingBottom: 110,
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
              Nenhum administrador encontrado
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
              Tente alterar os termos da busca ou selecione outro filtro.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const isCurrentUser = item.email === CURRENT_ADMIN_EMAIL
          const isActive = item.status === 'active'

          return (
            <View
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
              {/* Header card details */}
              <View className="flex-row justify-between items-start mb-3">
                <View className="flex-1">
                  <View className="flex-row items-center gap-2 flex-wrap">
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color: colors.foreground,
                        fontSize: 16,
                      }}
                    >
                      {item.name}
                    </Text>
                    {isCurrentUser && (
                      <View className="bg-blue-50 dark:bg-blue-950/30 px-2 py-0.5 rounded-full">
                        <Text
                          style={{
                            fontFamily: 'DMSans_700Bold',
                            color: '#3b82f6',
                            fontSize: 9,
                          }}
                        >
                          VOCÊ
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 12,
                      marginTop: 2,
                    }}
                  >
                    @{item.login}
                  </Text>
                </View>

                {/* Badges */}
                <View className="flex-row gap-1.5 items-center">
                  <View
                    style={{
                      backgroundColor:
                        item.role === 'SUPER_ADMIN'
                          ? `${colors.primary}15`
                          : `${colors.muted}60`,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 8,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color:
                          item.role === 'SUPER_ADMIN'
                            ? colors.primary
                            : colors.mutedForeground,
                        fontSize: 9,
                      }}
                    >
                      {item.role === 'SUPER_ADMIN' ? 'SUPER ADMIN' : 'ADMIN'}
                    </Text>
                  </View>

                  <View
                    style={{
                      backgroundColor: isActive
                        ? `${colors.primary}12`
                        : `${colors.destructive}12`,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 8,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color: isActive ? colors.primary : colors.destructive,
                        fontSize: 9,
                      }}
                    >
                      {isActive ? 'ATIVO' : 'INATIVO'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Card Meta details */}
              <View style={{ gap: 6, marginBottom: 16 }}>
                <View className="flex-row items-center gap-2">
                  <Mail size={12} color={colors.mutedForeground} />
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.foreground,
                      fontSize: 12,
                    }}
                  >
                    {item.email}
                  </Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <Calendar size={12} color={colors.mutedForeground} />
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 11,
                    }}
                  >
                    Criado em: {item.createdAt}
                  </Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <Clock size={12} color={colors.mutedForeground} />
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 11,
                    }}
                  >
                    Último acesso: {item.lastAccess}
                  </Text>
                </View>
              </View>

              {/* Action buttons footer */}
              <View className="flex-row justify-end gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                <TouchableOpacity
                  onPress={() => handleOpenEdit(item)}
                  style={{
                    backgroundColor: `${colors.muted}40`,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Edit2 size={13} color={colors.foreground} />
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: colors.foreground,
                      fontSize: 12,
                    }}
                  >
                    Editar
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleToggleStatus(item)}
                  style={{
                    backgroundColor: isActive
                      ? `${colors.destructive}12`
                      : `${colors.primary}12`,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    opacity: isCurrentUser ? 0.4 : 1,
                  }}
                >
                  <Power
                    size={13}
                    color={isActive ? colors.destructive : colors.primary}
                  />
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: isActive ? colors.destructive : colors.primary,
                      fontSize: 12,
                    }}
                  >
                    {isActive ? 'Desativar' : 'Ativar'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleDeleteAdmin(item)}
                  style={{
                    backgroundColor: `${colors.destructive}12`,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    opacity: isCurrentUser ? 0.4 : 1,
                  }}
                >
                  <Trash2 size={13} color={colors.destructive} />
                  <Text
                    style={{
                      fontFamily: 'DMSans_500Medium',
                      color: colors.destructive,
                      fontSize: 12,
                    }}
                  >
                    Excluir
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )
        }}
      />

      {/* Floating Action Button (FAB) */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handleOpenCreate}
        style={{
          position: 'absolute',
          bottom: 40,
          right: 24,
          backgroundColor: colors.primary,
          width: 60,
          height: 60,
          borderRadius: 30,
          alignItems: 'center',
          justifyContent: 'center',
          elevation: 5,
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 6,
        }}
      >
        <Plus size={28} color={colors.primaryForeground} />
      </TouchableOpacity>

      {/* Create / Edit Modal */}
      <Modal
        visible={isModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsModalOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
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
              maxHeight: '85%',
            }}
          >
            {/* Modal header */}
            <View className="flex-row justify-between items-center mb-6">
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 20,
                }}
              >
                {editingAdmin
                  ? 'Editar Administrador'
                  : 'Adicionar Administrador'}
              </Text>
              <TouchableOpacity
                onPress={() => setIsModalOpen(false)}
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
                {/* Name field */}
                <Input
                  label="Nome Completo *"
                  value={formName}
                  onChangeText={setFormName}
                  placeholder="Ex: Lucas Furtado"
                  autoCorrect={false}
                />

                {/* Login field */}
                <Input
                  label="Login de Acesso *"
                  value={formLogin}
                  onChangeText={setFormLogin}
                  placeholder="Ex: lucas.furtado"
                  autoCapitalize="none"
                  autoCorrect={false}
                  // Disable login edit for safety
                  editable={!editingAdmin}
                  containerStyle={editingAdmin ? { opacity: 0.6 } : undefined}
                />

                {/* Email field */}
                <Input
                  label="E-mail Administrativo *"
                  value={formEmail}
                  onChangeText={setFormEmail}
                  placeholder="Ex: administrador@petlock.com.br"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                {/* Role choice */}
                <Text
                  style={{
                    fontFamily: 'DMSans_700Bold',
                    color: colors.foreground,
                    fontSize: 13,
                    marginTop: 4,
                  }}
                >
                  Perfil / Papel do Administrador
                </Text>

                <View className="flex-row gap-3">
                  <TouchableOpacity
                    onPress={() => setFormRole('ADMIN')}
                    style={{
                      flex: 1,
                      borderWidth: 1.5,
                      borderColor:
                        formRole === 'ADMIN' ? colors.primary : colors.border,
                      backgroundColor:
                        formRole === 'ADMIN'
                          ? `${colors.primary}08`
                          : colors.card,
                      borderRadius: 12,
                      padding: 14,
                      alignItems: 'center',
                      flexDirection: 'row',
                      gap: 8,
                    }}
                  >
                    <View
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 8,
                        borderWidth: 1.5,
                        borderColor:
                          formRole === 'ADMIN'
                            ? colors.primary
                            : colors.mutedForeground,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {formRole === 'ADMIN' && (
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: colors.primary,
                          }}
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
                        Admin
                      </Text>
                      <Text
                        style={{
                          fontFamily: 'DMSans_400Regular',
                          color: colors.mutedForeground,
                          fontSize: 10,
                          marginTop: 2,
                        }}
                      >
                        Gestão operacional padrão
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setFormRole('SUPER_ADMIN')}
                    style={{
                      flex: 1,
                      borderWidth: 1.5,
                      borderColor:
                        formRole === 'SUPER_ADMIN'
                          ? colors.primary
                          : colors.border,
                      backgroundColor:
                        formRole === 'SUPER_ADMIN'
                          ? `${colors.primary}08`
                          : colors.card,
                      borderRadius: 12,
                      padding: 14,
                      alignItems: 'center',
                      flexDirection: 'row',
                      gap: 8,
                    }}
                  >
                    <View
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 8,
                        borderWidth: 1.5,
                        borderColor:
                          formRole === 'SUPER_ADMIN'
                            ? colors.primary
                            : colors.mutedForeground,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {formRole === 'SUPER_ADMIN' && (
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: colors.primary,
                          }}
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
                        Super Admin
                      </Text>
                      <Text
                        style={{
                          fontFamily: 'DMSans_400Regular',
                          color: colors.mutedForeground,
                          fontSize: 10,
                          marginTop: 2,
                        }}
                      >
                        Acesso total às permissões
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            {/* Modal actions */}
            <View className="flex-row gap-3 mt-2">
              <Button
                title="Cancelar"
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => setIsModalOpen(false)}
              />
              <Button
                title={editingAdmin ? 'Salvar Alterações' : 'Cadastrar'}
                style={{ flex: 1 }}
                onPress={handleSaveAdmin}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}
