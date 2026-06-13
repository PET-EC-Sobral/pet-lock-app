import { Platform } from 'react-native'
import { supabase } from './supabase'

export interface LogParams {
  type:
    | 'login_admin'
    | 'create_user'
    | 'edit_user'
    | 'revoke_credential'
    | 'enable_enroll'
    | 'ble_failure'
    | 'sync_failure'
    | string
  title: string
  description: string
  operatorId?: string | null
  status?: 'success' | 'failure' | 'warning'
  payload?: object
}

export async function logTechnicalEvent({
  type,
  title,
  description,
  operatorId,
  status = 'success',
  payload = {},
}: LogParams) {
  try {
    const deviceInfo = `${Platform.OS} ${Platform.Version || ''}`.trim()

    let finalOperatorId = operatorId
    if (!finalOperatorId) {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      finalOperatorId = session?.user?.id || null
    }

    const { error } = await supabase.from('technical_logs').insert([
      {
        type,
        title,
        description,
        operator_id: finalOperatorId,
        device_info: deviceInfo,
        status,
        payload,
      },
    ])

    if (error) {
      console.error('Failed to save technical log:', error)
    }
  } catch (err) {
    console.error('Error in logTechnicalEvent:', err)
  }
}
