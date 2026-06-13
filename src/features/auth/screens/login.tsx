import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Lock, Mail } from 'lucide-react-native'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Logo } from '@/components/ui/logo'
import { useAppTheme } from '@/theme/provider'
import { useAuth } from '../context/auth-context'

const loginSchema = z.object({
  email: z
    .string()
    .email('Digite um e-mail válido')
    .min(1, 'O e-mail é obrigatório'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres'),
})

type LoginFormData = z.infer<typeof loginSchema>

export function LoginScreen() {
  // biome-ignore lint/suspicious/noExplicitAny: standard react-navigation typings
  const navigation = useNavigation<NativeStackNavigationProp<any>>()
  const { colors } = useAppTheme()
  const { signIn } = useAuth()
  const [loading, setLoading] = useState(false)

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const handleLogin = async (data: LoginFormData) => {
    setLoading(true)
    try {
      await signIn(data.email, data.password)
      navigation.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      })
    } catch (err: any) {
      console.error('Login error:', err)
      Alert.alert(
        'Erro ao Entrar',
        err.message || 'Ocorreu um erro ao realizar o login. Tente novamente.',
      )
    } finally {
      setLoading(false)
    }
  }

  const forgotPasswordLink = (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => navigation.navigate('ForgotPassword')}
    >
      <Text
        style={{
          fontFamily: 'DMSans_500Medium',
          color: colors.primary,
        }}
        className="text-xs"
      >
        Esqueceu a senha?
      </Text>
    </TouchableOpacity>
  )

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingVertical: 16,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ flex: 1, justifyContent: 'center' }}>
            {/* Logo Section */}
            <View className="items-start mb-8">
              <Logo width={220} height={220 * (137 / 427)} />
            </View>

            {/* Form Section */}
            <View className="gap-5">
              {/* Email Input */}
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="E-mail"
                    icon={Mail}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.email?.message}
                    placeholder="Seu e-mail cadastrado"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                )}
              />

              {/* Password Input */}
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Senha"
                    labelRight={forgotPasswordLink}
                    icon={Lock}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.password?.message}
                    placeholder="Sua senha de acesso"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                )}
              />

              {/* Login Button */}
              <Button
                title="Entrar"
                loading={loading}
                onPress={handleSubmit(handleLogin)}
                style={{ marginTop: 16 }}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
