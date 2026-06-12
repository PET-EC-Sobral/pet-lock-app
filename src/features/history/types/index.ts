export type AccessResult = 'authorized' | 'denied'
export type AccessMethod = 'rfid' | 'digital'

export interface AccessLog {
  id: string
  userName: string
  userId?: string
  timestamp: string // Full description (e.g. "Hoje, 14:32")
  date: string // ISO date string (YYYY-MM-DD) for section grouping
  time: string // Format "HH:MM"
  method: AccessMethod
  credentialDetail: string // e.g. "UID: A1:B2:C3:D4" or "Dedo: Indicador Esquerdo"
  result: AccessResult
  denialReason?: string // e.g. "Credencial bloqueada", "Biometria incorreta"
  syncStatus: 'synced' | 'pending'
}

export type HistoryPeriodFilter = 'today' | 'seven_days' | 'all'
export type HistoryResultFilter = 'all' | 'authorized' | 'denied'
export type HistoryMethodFilter = 'all' | 'rfid' | 'digital'
