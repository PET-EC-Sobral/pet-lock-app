import type React from 'react'
import { createContext, useCallback, useContext, useState } from 'react'
import { Alert } from 'react-native'

export type ConnectionStatus =
  | 'disconnected'
  | 'searching'
  | 'connecting'
  | 'connected'
  | 'error'

interface LockConnectionContextType {
  connectionStatus: ConnectionStatus
  connectedDevice: string | null
  wifiStatus: 'connected' | 'disconnected'
  fingerprintsCount: number
  isScanning: boolean
  scannedDevices: Array<{ id: string; name: string; rssi: number }>
  startScanning: () => void
  connectDevice: (id: string) => Promise<void>
  disconnect: () => void
  remoteOpen: () => Promise<boolean>
  sendEnrollCommand: (
    userId: number,
    type: 'finger' | 'rfid',
    userName: string,
    fingerId?: number,
  ) => Promise<void>
  enrollStep: string
  enrollProgress: number
}

const LockConnectionContext = createContext<LockConnectionContextType | null>(
  null,
)

// Constants matching PlatformIO / ESP32 project SystemConfig.h
export const BLE_CONFIG = {
  deviceName: 'PET Lock',
  serviceUuid: '6E400001-B5A3-F393-E0A9-E50E24DCCA9E',
  rxUuid: '6E400002-B5A3-F393-E0A9-E50E24DCCA9E',
  txUuid: '6E400003-B5A3-F393-E0A9-E50E24DCCA9E',
}

export function LockConnectionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('disconnected')
  const [connectedDevice, setConnectedDevice] = useState<string | null>(null)
  const [wifiStatus, setWifiStatus] = useState<'connected' | 'disconnected'>(
    'disconnected',
  )
  const [fingerprintsCount, setFingerprintsCount] = useState<number>(0)
  const [isScanning, setIsScanning] = useState(false)
  const [scannedDevices, setScannedDevices] = useState<
    Array<{ id: string; name: string; rssi: number }>
  >([])

  // Enroll steps matching ESP32 EnrollUseCase status notifications
  const [enrollStep, setEnrollStep] = useState<string>('')
  const [enrollProgress, setEnrollProgress] = useState<number>(0)

  const startScanning = useCallback(() => {
    setIsScanning(true)
    setConnectionStatus('searching')
    setScannedDevices([])

    // Simulate BLE Scan
    setTimeout(() => {
      setScannedDevices([
        { id: '11:22:33:44:55:66', name: BLE_CONFIG.deviceName, rssi: -58 },
        { id: 'AA:BB:CC:DD:EE:FF', name: 'Smart TV Salon', rssi: -82 },
        { id: '88:99:00:11:22:33', name: 'Unknown Beacon', rssi: -90 },
      ])
      setIsScanning(false)
    }, 2000)
  }, [])

  const connectDevice = useCallback(
    async (id: string) => {
      const device = scannedDevices.find((d) => d.id === id)
      if (!device) return

      setConnectionStatus('connecting')

      // Simulate BLE Connection and GATT Services discovery
      await new Promise((resolve) => setTimeout(resolve, 1500))

      if (device.name === BLE_CONFIG.deviceName) {
        setConnectionStatus('connected')
        setConnectedDevice(device.name)

        // Simulate receiving system_status from the ESP32 BleAdapter.cpp line 101
        setWifiStatus('connected')
        setFingerprintsCount(6) // Simulated count of enrolled fingerprint slots
      } else {
        setConnectionStatus('error')
        Alert.alert(
          'Erro de Conexão',
          'O dispositivo selecionado não suporta o protocolo de controle da fechadura PET Lock.',
        )
      }
    },
    [scannedDevices],
  )

  const disconnect = useCallback(() => {
    setConnectionStatus('disconnected')
    setConnectedDevice(null)
    setWifiStatus('disconnected')
    setEnrollStep('')
    setEnrollProgress(0)
  }, [])

  const remoteOpen = useCallback(async (): Promise<boolean> => {
    if (connectionStatus !== 'connected') {
      Alert.alert('Erro', 'Fechadura não conectada por Bluetooth.')
      return false
    }

    // Simulate transmitting cmd: "remote_open" over RX UUID
    console.log(
      `[BLE TX] Sending JSON to RX (${BLE_CONFIG.rxUuid}): {"cmd": "remote_open"}`,
    )

    // Simulate lock delay
    await new Promise((resolve) => setTimeout(resolve, 1000))
    return true
  }, [connectionStatus])

  const sendEnrollCommand = useCallback(
    async (
      userId: number,
      type: 'finger' | 'rfid',
      userName: string,
      fingerId?: number,
    ) => {
      if (connectionStatus !== 'connected') {
        Alert.alert('Erro', 'Fechadura não conectada por Bluetooth.')
        return
      }

      // Simulate transmitting cmd: "enter_enroll" over RX UUID
      const payload = {
        cmd: 'enter_enroll',
        user_id: userId,
        type,
        user_name: userName,
        ...(type === 'finger' && { finger_id: fingerId }),
      }
      console.log(
        `[BLE TX] Sending JSON to RX (${BLE_CONFIG.rxUuid}): ${JSON.stringify(payload)}`,
      )

      // Simulate step by step notification from TX UUID (Notify)
      setEnrollProgress(0)

      if (type === 'finger') {
        setEnrollStep('place_finger_1')
        setEnrollProgress(20)

        await new Promise((resolve) => setTimeout(resolve, 1500))
        setEnrollStep('place_finger_2')
        setEnrollProgress(60)

        await new Promise((resolve) => setTimeout(resolve, 1500))
        setEnrollStep('success')
        setEnrollProgress(100)
        setFingerprintsCount((prev) => prev + 1)
      } else {
        setEnrollStep('wait_card')
        setEnrollProgress(30)

        await new Promise((resolve) => setTimeout(resolve, 2000))
        setEnrollStep('success')
        setEnrollProgress(100)
      }
    },
    [connectionStatus],
  )

  return (
    <LockConnectionContext.Provider
      value={{
        connectionStatus,
        connectedDevice,
        wifiStatus,
        fingerprintsCount,
        isScanning,
        scannedDevices,
        startScanning,
        connectDevice,
        disconnect,
        remoteOpen,
        sendEnrollCommand,
        enrollStep,
        enrollProgress,
      }}
    >
      {children}
    </LockConnectionContext.Provider>
  )
}

export function useLockConnection() {
  const context = useContext(LockConnectionContext)
  if (!context) {
    throw new Error(
      'useLockConnection must be used within a LockConnectionProvider',
    )
  }
  return context
}
