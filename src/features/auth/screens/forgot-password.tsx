import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react-native'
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

const forgotPasswordSchema = z.object({
  email: z
    .string()
    .email('Digite um e-mail válido')
    .min(1, 'O e-mail é obrigatório'),
})

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>

export function ForgotPasswordScreen() {
  // biome-ignore lint/suspicious/noExplicitAny: standard react-navigation typings
  const navigation = useNavigation<NativeStackNavigationProp<any>>()
  const { colors } = useAppTheme()
  const { resetPassword } = useAuth()
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState('')

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  })

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setIsLoading(true)
    setSubmittedEmail(data.email)

    try {
      await resetPassword(data.email)
      setIsSubmitted(true)
    } catch (err: any) {
      console.error('Password reset error:', err)
      Alert.alert(
        'Erro ao Enviar',
        err.message ||
          'Não foi possível processar o envio. Verifique se o e-mail está cadastrado.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoBack = () => {
    navigation.goBack()
  }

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
          {/* Back Button */}
          <TouchableOpacity
            onPress={handleGoBack}
            className="flex-row items-center mb-6 self-start"
            style={{ marginTop: 8 }}
            activeOpacity={0.7}
          >
            <ArrowLeft size={20} color={colors.foreground} className="mr-2" />
            <Text
              style={{
                fontFamily: 'DMSans_500Medium',
                color: colors.foreground,
                fontSize: 14,
              }}
            >
              Voltar ao Login
            </Text>
          </TouchableOpacity>

          <View style={{ flex: 1, justifyContent: 'center' }}>
            {!isSubmitted ? (
              <>
                {/* Header Section */}
                <View className="mb-8 items-start">
                  <Logo width={180} height={180 * (137 / 427)} />
                  <Text
                    style={{
                      fontFamily: 'DMSans_700Bold',
                      color: colors.foreground,
                      fontSize: 24,
                      marginTop: 24,
                    }}
                  >
                    Recuperar Acesso
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 14,
                      marginTop: 8,
                      lineHeight: 20,
                    }}
                  >
                    Insira seu e-mail cadastrado. Enviaremos um link temporário
                    com as instruções para redefinir sua senha de administrador.
                  </Text>
                </View>

                {/* Form Section */}
                <View className="gap-5">
                  <Controller
                    control={control}
                    name="email"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <Input
                        label="E-mail Administrativo"
                        icon={Mail}
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        error={errors.email?.message}
                        placeholder="seu-email@empresa.com"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                      />
                    )}
                  />

                  <Button
                    title="Enviar Link de Recuperação"
                    loading={isLoading}
                    onPress={handleSubmit(onSubmit)}
                    style={{ marginTop: 8 }}
                  />
                </View>
              </>
            ) : (
              /* Success State */
              <View className="items-center justify-center py-8 gap-6">
                <View
                  style={{
                    backgroundColor: `${colors.primary}15`,
                    width: 72,
                    height: 72,
                    borderRadius: 36,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircle2 size={40} color={colors.primary} />
                </View>

                <View className="items-center gap-2">
                  <Text
                    style={{
                      fontFamily: 'DMSans_700Bold',
                      color: colors.foreground,
                      fontSize: 22,
                      textAlign: 'center',
                    }}
                  >
                    Instruções Enviadas!
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'DMSans_400Regular',
                      color: colors.mutedForeground,
                      fontSize: 14,
                      textAlign: 'center',
                      lineHeight: 20,
                      paddingHorizontal: 16,
                    }}
                  >
                    Enviamos um e-mail de recuperação para{' '}
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        color: colors.foreground,
                      }}
                    >
                      {submittedEmail}
                    </Text>
                    . Verifique sua caixa de entrada e siga os passos indicados.
                  </Text>
                </View>

                <Button
                  title="Voltar para a Tela de Login"
                  onPress={handleGoBack}
                  style={{ width: '100%', marginTop: 16 }}
                />
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
