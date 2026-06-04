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

export type FilterType =
  | 'all'
  | 'active'
  | 'pending'
  | 'blocked'
  | 'no_rfid'
  | 'no_digital'
  | 'sync_error'
