import type React from 'react'
import { createContext, useCallback, useContext, useState, useEffect, useRef } from 'react'
import { Alert, PermissionsAndroid, Platform, NativeEventEmitter, NativeModules } from 'react-native'
import BleManager from 'react-native-ble-manager'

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
  enrollDetails: string | null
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



// Helper: UTF-8 friendly string to byte array
function stringToBytes(str: string): number[] {
  const bytes: number[] = []
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i)
    if (code < 0x80) {
      bytes.push(code)
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f))
    } else if (code < 0xd800 || code >= 0xe000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
    } else {
      i++
      const utf32 = 0x10000 + (((code & 0x3ff) << 10) | (str.charCodeAt(i) & 0x3ff))
      bytes.push(
        0xf0 | (utf32 >> 18),
        0x80 | ((utf32 >> 12) & 0x3f),
        0x80 | ((utf32 >> 6) & 0x3f),
        0x80 | (utf32 & 0x3f)
      )
    }
  }
  return bytes
}

// Helper: Bytes to String
function bytesToString(bytes: number[]): string {
  let result = ''
  for (let i = 0; i < bytes.length; i++) {
    result += String.fromCharCode(bytes[i])
  }
  return result
}

// Runtime Permissions request helper for Android
const requestPermissions = async (): Promise<boolean> => {
  if (Platform.OS === 'android') {
    const apiLevel = Platform.Version as number
    if (apiLevel >= 31) {
      try {
        const result = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        ])
        return (
          result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] === PermissionsAndroid.RESULTS.GRANTED &&
          result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED &&
          result[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED
        )
      } catch (err) {
        console.error('[BLE] Permission request error:', err)
        return false
      }
    } else {
      try {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        )
        return result === PermissionsAndroid.RESULTS.GRANTED
      } catch (err) {
        console.error('[BLE] Location permission request error:', err)
        return false
      }
    }
  }
  return true
}

export function LockConnectionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('disconnected')
  const [connectedDevice, setConnectedDevice] = useState<string | null>(null)
  const [connectedDeviceId, setConnectedDeviceId] = useState<string | null>(null)
  const [wifiStatus, setWifiStatus] = useState<'connected' | 'disconnected'>(
    'disconnected',
  )
  const [fingerprintsCount, setFingerprintsCount] = useState<number>(0)
  const [isScanning, setIsScanning] = useState(false)
  const [scannedDevices, setScannedDevices] = useState<
    Array<{ id: string; name: string; rssi: number }>
  >([])

  const [enrollStep, setEnrollStep] = useState<string>('')
  const [enrollProgress, setEnrollProgress] = useState<number>(0)
  const [enrollDetails, setEnrollDetails] = useState<string | null>(null)

  // Keep latest state in ref to access it in event listener callbacks without closures issue
  const stateRef = useRef({ connectionStatus, connectedDeviceId })
  useEffect(() => {
    stateRef.current = { connectionStatus, connectedDeviceId }
  }, [connectionStatus, connectedDeviceId])

  // Initialize BleManager and event listeners on mount
  useEffect(() => {
    BleManager.start({ showAlert: false })
      .then(() => console.log('[BLE] BleManager initialized.'))
      .catch((err) => console.error('[BLE] Failed to initialize BleManager:', err))

    const handleDiscoverPeripheral = (peripheral: any) => {
      const name = peripheral.name || peripheral.advertising?.localName || 'Unknown Device'
      const serviceUUIDs = peripheral.advertising?.serviceUUIDs || []
      const matchesUuid = serviceUUIDs.some(
        (uuid: string) => uuid.toLowerCase() === BLE_CONFIG.serviceUuid.toLowerCase()
      )
      const matchesName = name === BLE_CONFIG.deviceName
      
      console.log(`[BLE Scan] Found: ID=${peripheral.id}, Name=${name}, RSSI=${peripheral.rssi}, Matches UUID=${matchesUuid}, Matches Name=${matchesName}`)
      
      if (matchesName || matchesUuid) {
        const displayName = name !== 'Unknown Device' ? name : BLE_CONFIG.deviceName
        setScannedDevices((prev) => {
          if (prev.some((d) => d.id === peripheral.id)) {
            return prev.map((d) =>
              d.id === peripheral.id ? { ...d, name: displayName, rssi: peripheral.rssi } : d,
            )
          }
          return [...prev, { id: peripheral.id, name: displayName, rssi: peripheral.rssi }]
        })
      }
    }

    const handleStopScan = () => {
      setIsScanning(false)
      setConnectionStatus((prev) =>
        prev === 'searching' ? 'disconnected' : prev,
      )
      console.log('[BLE] Scan stopped.')
    }

    const handleDisconnectPeripheral = (data: any) => {
      console.log(`[BLE] Disconnected from: ${data.peripheral}`)
      if (data.peripheral === stateRef.current.connectedDeviceId) {
        setConnectionStatus('disconnected')
        setConnectedDevice(null)
        setConnectedDeviceId(null)
        setWifiStatus('disconnected')
      }
    }

    const handleUpdateValue = (data: any) => {
      if (
        data.service.toLowerCase() === BLE_CONFIG.serviceUuid.toLowerCase() &&
        data.characteristic.toLowerCase() === BLE_CONFIG.txUuid.toLowerCase()
      ) {
        const message = bytesToString(data.value)
        console.log('[BLE RX Notify] Msg:', message)
        try {
          const json = JSON.parse(message)
          if (json.event === 'system_status') {
            setWifiStatus(json.wifi === 'connected' ? 'connected' : 'disconnected')
            setFingerprintsCount(json.fingerprints_count || 0)
            setConnectionStatus('connected')
          } else if (json.event === 'enroll_status') {
            setEnrollStep(json.status)
            setEnrollDetails(json.details || null)
            if (json.status === 'place_finger_1') {
              setEnrollProgress(20)
            } else if (json.status === 'place_finger_2') {
              setEnrollProgress(60)
            } else if (json.status === 'wait_card') {
              setEnrollProgress(30)
            } else if (json.status === 'success') {
              setEnrollProgress(100)
              if (json.details?.startsWith('fingerprint_index:')) {
                const match = json.details.match(/fingerprint_index:(\d+)/)
                if (match) {
                  // We can update the count, or wait for refresh
                }
              }
            } else if (json.status === 'failed') {
              setEnrollProgress(0)
            }
          }
        } catch (err) {
          console.error('[BLE] Failed to parse JSON notify:', err, 'Raw:', message)
        }
      }
    }

    const discoverListener = BleManager.onDiscoverPeripheral(
      handleDiscoverPeripheral,
    )
    const stopListener = BleManager.onStopScan(
      handleStopScan,
    )
    const disconnectListener = BleManager.onDisconnectPeripheral(
      handleDisconnectPeripheral,
    )
    const updateValueListener = BleManager.onDidUpdateValueForCharacteristic(
      handleUpdateValue,
    )

    return () => {
      discoverListener.remove()
      stopListener.remove()
      disconnectListener.remove()
      updateValueListener.remove()
    }
  }, [])

  const startScanning = useCallback(async () => {
    const hasPermission = await requestPermissions()
    if (!hasPermission) {
      Alert.alert(
        'Permissão Necessária',
        'O aplicativo precisa de permissões de Bluetooth e Localização para se conectar à fechadura.',
      )
      return
    }

    if (Platform.OS === 'android') {
      try {
        await BleManager.enableBluetooth()
      } catch (err) {
        console.warn('[BLE] User denied Bluetooth activation:', err)
        Alert.alert(
          'Bluetooth Necessário',
          'Ative o Bluetooth nas configurações do seu celular para buscar a fechadura.',
        )
        return
      }
    }

    setIsScanning(true)
    setConnectionStatus('searching')
    setScannedDevices([])

    try {
      await BleManager.scan({
        serviceUUIDs: [],
        seconds: 5,
        allowDuplicates: true,
      })
      console.log('[BLE] Scanning started.')
    } catch (err) {
      console.error('[BLE] Scan start failed:', err)
      setIsScanning(false)
      setConnectionStatus('disconnected')
    }
  }, [])

  const connectDevice = useCallback(
    async (id: string) => {
      const device = scannedDevices.find((d) => d.id === id)
      if (!device) return

      setConnectionStatus('connecting')
      setIsScanning(false)

      try {
        await BleManager.stopScan()
        await BleManager.connect(id)
        console.log(`[BLE] Connected to ${id}`)
        setConnectedDevice(device.name)
        setConnectedDeviceId(id)

        // Discover GATT services and characteristics
        await BleManager.retrieveServices(id)

        // Request MTU on Android
        if (Platform.OS === 'android') {
          try {
            await BleManager.requestMTU(id, 512)
            console.log('[BLE] MTU 512 requested.')
          } catch (mtuErr) {
            console.warn('[BLE] MTU request failed:', mtuErr)
          }
        }

        // Start listening to notify events on TX characteristic
        await BleManager.startNotification(
          id,
          BLE_CONFIG.serviceUuid,
          BLE_CONFIG.txUuid,
        )
        console.log('[BLE] Subscribed to TX notifications.')
        setConnectionStatus('connected')
      } catch (err) {
        console.error('[BLE] Connection failed:', err)
        setConnectionStatus('error')
        Alert.alert(
          'Erro de Conexão',
          'Não foi possível estabelecer conexão Bluetooth com a fechadura.',
        )
      }
    },
    [scannedDevices],
  )

  const disconnect = useCallback(async () => {
    const devId = stateRef.current.connectedDeviceId
    if (!devId) return

    try {
      await BleManager.disconnect(devId)
      console.log(`[BLE] Disconnected from ${devId}`)
    } catch (err) {
      console.error('[BLE] Disconnection failed:', err)
    } finally {
      setConnectionStatus('disconnected')
      setConnectedDevice(null)
      setConnectedDeviceId(null)
      setWifiStatus('disconnected')
      setEnrollStep('')
      setEnrollProgress(0)
      setEnrollDetails(null)
    }
  }, [])

  const remoteOpen = useCallback(async (): Promise<boolean> => {
    const devId = stateRef.current.connectedDeviceId
    if (stateRef.current.connectionStatus !== 'connected' || !devId) {
      Alert.alert('Erro', 'Fechadura não conectada por Bluetooth.')
      return false
    }

    const payload = { cmd: 'remote_open' }
    const data = stringToBytes(JSON.stringify(payload))

    try {
      console.log('[BLE TX] Sending remote_open command')
      await BleManager.write(
        devId,
        BLE_CONFIG.serviceUuid,
        BLE_CONFIG.rxUuid,
        data,
      )
      return true
    } catch (err) {
      console.error('[BLE TX] remote_open write failed:', err)
      Alert.alert('Erro', 'Falha ao enviar comando de abertura.')
      return false
    }
  }, [])

  const sendEnrollCommand = useCallback(
    async (
      userId: number,
      type: 'finger' | 'rfid',
      userName: string,
      fingerId?: number,
    ) => {
      const devId = stateRef.current.connectedDeviceId
      if (stateRef.current.connectionStatus !== 'connected' || !devId) {
        Alert.alert('Erro', 'Fechadura não conectada por Bluetooth.')
        return
      }

      const payload = {
        cmd: 'enter_enroll',
        user_id: userId,
        type,
        user_name: userName,
        ...(type === 'finger' && { finger_id: fingerId }),
      }
      const data = stringToBytes(JSON.stringify(payload))

      try {
        setEnrollStep('initializing')
        setEnrollProgress(0)
        setEnrollDetails(null)
        console.log('[BLE TX] Sending enter_enroll command:', payload)
        await BleManager.write(
          devId,
          BLE_CONFIG.serviceUuid,
          BLE_CONFIG.rxUuid,
          data,
        )
      } catch (err) {
        console.error('[BLE TX] enter_enroll write failed:', err)
        setEnrollStep('failed')
        setEnrollDetails('write_failed')
        Alert.alert('Erro', 'Falha ao iniciar o modo de cadastro.')
      }
    },
    [],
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
        enrollDetails,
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
