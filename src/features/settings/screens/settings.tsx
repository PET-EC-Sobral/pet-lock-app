import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  Bluetooth,
  ChevronRight,
  FileText,
  LogOut,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sun,
  User,
} from 'lucide-react-native'
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAppTheme } from '@/theme/provider'
import { useAuth } from '../../auth/context/auth-context'
import { useLockConnection } from '../../locks/context/lock-connection-context'

export function SettingsScreen() {
  const { colors, radius, shadows, preference, setPreference } = useAppTheme()
  // biome-ignore lint/suspicious/noExplicitAny: standard react-navigation typings
  const navigation = useNavigation<NativeStackNavigationProp<any>>()

  const { connectionStatus, connectedDevice } = useLockConnection()
  const { adminProfile, signOut } = useAuth()

  const handleLogout = () => {
    Alert.alert(
      'Sair da Conta',
      'Tem certeza de que deseja encerrar a sessão administrativa?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut()
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              })
            } catch (err) {
              console.error('Logout error:', err)
              Alert.alert(
                'Erro ao Sair',
                'Ocorreu um erro ao sair. Tente novamente.',
              )
            }
          },
        },
      ],
    )
  }

  const handleThemeChange = (theme: 'light' | 'dark' | 'system') => {
    setPreference(theme)
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View className="mt-8 mb-6">
          <Text
            style={{
              fontFamily: 'Clash Display',
              fontWeight: 700,
              color: colors.foreground,
              fontSize: 28,
            }}
          >
            Configurações
          </Text>
          <Text
            style={{
              fontFamily: 'DMSans_400Regular',
              color: colors.mutedForeground,
              fontSize: 14,
              marginTop: 2,
            }}
          >
            Ajustar preferências do sistema e do aplicativo
          </Text>
        </View>

        {/* Administrator Profile Card */}
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.base,
            padding: 20,
            marginBottom: 24,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 16,
            ...shadows,
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: `${colors.primary}15`,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <User size={28} color={colors.primary} />
          </View>
          <View className="flex-1">
            <Text
              style={{
                fontFamily: 'DMSans_700Bold',
                color: colors.foreground,
                fontSize: 16,
              }}
            >
              {adminProfile?.name || 'Administrador'}
            </Text>
            <Text
              style={{
                fontFamily: 'DMSans_400Regular',
                color: colors.mutedForeground,
                fontSize: 12,
                marginTop: 2,
              }}
            >
              {adminProfile?.email || ''}
            </Text>
            <View className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full mt-1.5 self-start">
              <Text
                style={{
                  fontFamily: 'DMSans_700Bold',
                  color: colors.foreground,
                  fontSize: 9,
                }}
              >
                {adminProfile?.role === 'SUPER_ADMIN' ? 'SUPER ADMIN' : 'ADMIN'}
              </Text>
            </View>
          </View>
        </View>

        {/* Theme Preferences */}
        <Text
          style={{
            fontFamily: 'DMSans_700Bold',
            color: colors.foreground,
            fontSize: 14,
            marginBottom: 12,
          }}
        >
          Aparência do Aplicativo
        </Text>

        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.sm,
            padding: 16,
            marginBottom: 24,
            ...shadows,
          }}
        >
          <View className="flex-row gap-3">
            {/* Light Option */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleThemeChange('light')}
              style={{
                flex: 1,
                backgroundColor:
                  preference === 'light'
                    ? `${colors.primary}12`
                    : colors.background,
                borderColor:
                  preference === 'light' ? colors.primary : colors.border,
                borderWidth: 1.5,
                borderRadius: 12,
                padding: 12,
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Sun
                size={18}
                color={
                  preference === 'light'
                    ? colors.primary
                    : colors.mutedForeground
                }
              />
              <Text
                style={{
                  fontFamily:
                    preference === 'light'
                      ? 'DMSans_700Bold'
                      : 'DMSans_500Medium',
                  color: colors.foreground,
                  fontSize: 11,
                }}
              >
                Claro
              </Text>
            </TouchableOpacity>

            {/* Dark Option */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleThemeChange('dark')}
              style={{
                flex: 1,
                backgroundColor:
                  preference === 'dark'
                    ? `${colors.primary}12`
                    : colors.background,
                borderColor:
                  preference === 'dark' ? colors.primary : colors.border,
                borderWidth: 1.5,
                borderRadius: 12,
                padding: 12,
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Moon
                size={18}
                color={
                  preference === 'dark'
                    ? colors.primary
                    : colors.mutedForeground
                }
              />
              <Text
                style={{
                  fontFamily:
                    preference === 'dark'
                      ? 'DMSans_700Bold'
                      : 'DMSans_500Medium',
                  color: colors.foreground,
                  fontSize: 11,
                }}
              >
                Escuro
              </Text>
            </TouchableOpacity>

            {/* System Option */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleThemeChange('system')}
              style={{
                flex: 1,
                backgroundColor:
                  preference === 'system'
                    ? `${colors.primary}12`
                    : colors.background,
                borderColor:
                  preference === 'system' ? colors.primary : colors.border,
                borderWidth: 1.5,
                borderRadius: 12,
                padding: 12,
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Smartphone
                size={18}
                color={
                  preference === 'system'
                    ? colors.primary
                    : colors.mutedForeground
                }
              />
              <Text
                style={{
                  fontFamily:
                    preference === 'system'
                      ? 'DMSans_700Bold'
                      : 'DMSans_500Medium',
                  color: colors.foreground,
                  fontSize: 11,
                }}
              >
                Sistema
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Administration Sections */}
        <Text
          style={{
            fontFamily: 'DMSans_700Bold',
            color: colors.foreground,
            fontSize: 14,
            marginBottom: 12,
          }}
        >
          Gerenciamento e Hardware
        </Text>

        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.sm,
            paddingVertical: 8,
            marginBottom: 24,
            ...shadows,
          }}
        >
          {/* Bluetooth Lock connection row */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('LockConnection')}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <View className="flex-row items-center gap-3">
              <Bluetooth size={20} color={colors.foreground} />
              <View>
                <Text
                  style={{
                    fontFamily: 'DMSans_500Medium',
                    color: colors.foreground,
                    fontSize: 13,
                  }}
                >
                  Fechaduras Vinculadas
                </Text>
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 11,
                    marginTop: 2,
                  }}
                >
                  {connectionStatus === 'connected'
                    ? `Conectado: ${connectedDevice}`
                    : 'Nenhuma fechadura pareada'}
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={colors.mutedForeground} />
          </TouchableOpacity>

          {/* Manage Administrators row */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('AdminsManagement')}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <View className="flex-row items-center gap-3">
              <ShieldAlert size={20} color={colors.foreground} />
              <View>
                <Text
                  style={{
                    fontFamily: 'DMSans_500Medium',
                    color: colors.foreground,
                    fontSize: 13,
                  }}
                >
                  Administradores do Sistema
                </Text>
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 11,
                    marginTop: 2,
                  }}
                >
                  Gerenciar quem acessa este aplicativo
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={colors.mutedForeground} />
          </TouchableOpacity>

          {/* Technical audit logs row */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('TechnicalLogs')}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View className="flex-row items-center gap-3">
              <FileText size={20} color={colors.foreground} />
              <View>
                <Text
                  style={{
                    fontFamily: 'DMSans_500Medium',
                    color: colors.foreground,
                    fontSize: 13,
                  }}
                >
                  Logs Técnicos e Auditoria
                </Text>
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 11,
                    marginTop: 2,
                  }}
                >
                  Auditar ações de hardware e banco de dados
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        {/* Security & Policies */}
        <Text
          style={{
            fontFamily: 'DMSans_700Bold',
            color: colors.foreground,
            fontSize: 14,
            marginBottom: 12,
          }}
        >
          Segurança e Termos
        </Text>

        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.sm,
            paddingVertical: 8,
            marginBottom: 32,
            ...shadows,
          }}
        >
          {/* Policy policy row */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              Alert.alert(
                'Política de Segurança',
                'O aplicativo utiliza criptografia AES-128 para tráfego local BLE e protocolo TLS 1.3 para conexões com a API do Supabase.',
              )
            }}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View className="flex-row items-center gap-3">
              <ShieldCheck size={20} color={colors.foreground} />
              <View>
                <Text
                  style={{
                    fontFamily: 'DMSans_500Medium',
                    color: colors.foreground,
                    fontSize: 13,
                  }}
                >
                  Política de Segurança
                </Text>
                <Text
                  style={{
                    fontFamily: 'DMSans_400Regular',
                    color: colors.mutedForeground,
                    fontSize: 11,
                    marginTop: 2,
                  }}
                >
                  Normas de proteção de dados e autenticação
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        {/* Logout button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleLogout}
          style={{
            backgroundColor: `${colors.destructive}12`,
            borderColor: colors.destructive,
            borderWidth: 1,
            borderRadius: radius.sm,
            paddingVertical: 16,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: 8,
          }}
        >
          <LogOut size={18} color={colors.destructive} />
          <Text
            style={{
              fontFamily: 'DMSans_700Bold',
              color: colors.destructive,
              fontSize: 14,
            }}
          >
            Encerrar Sessão Administrativa
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}
