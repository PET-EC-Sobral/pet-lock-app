import type { FilterType, User } from '../types'

export const INITIAL_USERS: User[] = [
  {
    id: 'USR-001',
    name: 'Ana Silva',
    email: 'ana.silva@empresa.com',
    status: 'active',
    credentials: ['rfid', 'digital'],
    rfidUid: 'A1:B2:C3:D4',
    fingerprintIndex: 3,
    fingerprintName: 'Indicador Esquerdo',
    lastActivity: 'Hoje, 14:32',
    syncStatus: 'synced',
    createdAt: '12/01/2026',
    createdBy: 'Admin Carlos',
  },
  {
    id: 'USR-002',
    name: 'Bruno Souza',
    email: 'bruno.souza@empresa.com',
    status: 'pending',
    credentials: ['rfid'],
    rfidUid: 'E5:F6:G7:H8',
    lastActivity: 'Nunca',
    syncStatus: 'pending',
    createdAt: '03/06/2026',
    createdBy: 'Admin Carlos',
  },
  {
    id: 'USR-003',
    name: 'Carla Costa',
    email: 'carla.costa@empresa.com',
    status: 'blocked',
    credentials: ['digital'],
    fingerprintIndex: 6,
    fingerprintName: 'Indicador Direito',
    lastActivity: 'Ontem, 18:15',
    syncStatus: 'synced',
    createdAt: '22/02/2026',
    createdBy: 'Admin Carlos',
  },
  {
    id: 'USR-004',
    name: 'Diego Oliveira',
    email: 'diego.oliveira@empresa.com',
    status: 'active',
    credentials: ['rfid'],
    rfidUid: '99:88:77:66',
    lastActivity: '02 Jun, 09:10',
    syncStatus: 'error',
    createdAt: '15/04/2026',
    createdBy: 'Admin Carlos',
  },
  {
    id: 'USR-005',
    name: 'Elisa Santos',
    email: 'elisa.santos@empresa.com',
    status: 'active',
    credentials: [],
    lastActivity: 'Nunca',
    syncStatus: 'synced',
    createdAt: '01/06/2026',
    createdBy: 'Admin Carlos',
  },
]

export const CREDENTIAL_OPTIONS = [
  {
    key: 'rfid',
    label: 'Apenas Cartão RFID',
    desc: 'Usuário abre a fechadura aproximando o tag RFID físico.',
  },
  {
    key: 'digital',
    label: 'Apenas Digital (Biometria)',
    desc: 'Usuário aproxima a digital no sensor local do ESP32.',
  },
  {
    key: 'both',
    label: 'Ambos (RFID + Digital)',
    desc: 'Garante flexibilidade utilizando biometria ou cartão RFID.',
  },
] as const

export const FINGERPRINT_MAP = [
  'Mindinho Esquerdo',
  'Anelar Esquerdo',
  'Médio Esquerdo',
  'Indicador Esquerdo',
  'Polegar Esquerdo',
  'Polegar Direito',
  'Indicador Direito',
  'Médio Direito',
  'Anelar Direito',
  'Mindinho Direito',
]

export const FILTER_TABS: { type: FilterType; label: string }[] = [
  { type: 'all', label: 'Todos' },
  { type: 'active', label: 'Ativos' },
  { type: 'pending', label: 'Pendentes' },
  { type: 'blocked', label: 'Bloqueados' },
  { type: 'no_rfid', label: 'Sem RFID' },
  { type: 'no_digital', label: 'Sem Digital' },
  { type: 'sync_error', label: 'Erro Sync' },
]
