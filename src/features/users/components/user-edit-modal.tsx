import { useEffect, useState } from 'react'
import { Alert, Modal, Text, View } from 'react-native'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAppTheme } from '@/theme/provider'
import type { User } from '../types'

interface UserEditModalProps {
  visible: boolean
  user: User | null
  onClose: () => void
  onSave: (name: string, email: string) => void
}

export function UserEditModal({
  visible,
  user,
  onClose,
  onSave,
}: UserEditModalProps) {
  const { colors, radius } = useAppTheme()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  useEffect(() => {
    if (user) {
      setName(user.name)
      setEmail(user.email || '')
    }
  }, [user])

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'O nome do usuário não pode estar vazio.')
      return
    }
    onSave(name, email)
  }

  if (!user) return null

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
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
              value={name}
              onChangeText={setName}
              placeholder="Nome do usuário"
              autoCorrect={false}
            />

            <Input
              label="E-mail (Opcional)"
              value={email}
              onChangeText={setEmail}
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
              onPress={onClose}
            />
            <Button title="Salvar" style={{ flex: 1 }} onPress={handleSave} />
          </View>
        </View>
      </View>
    </Modal>
  )
}
