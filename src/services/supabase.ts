import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase URL or Anon Key is missing. Check your .env file configurations.',
  )
}

class MemoryStorage {
  private store: Record<string, string> = {}

  async getItem(key: string): Promise<string | null> {
    return this.store[key] || null
  }

  async setItem(key: string, value: string): Promise<void> {
    this.store[key] = value
  }

  async removeItem(key: string): Promise<void> {
    delete this.store[key]
  }
}

class ResilientStorage {
  private memoryFallback = new MemoryStorage()
  private useMemory = false

  async getItem(key: string): Promise<string | null> {
    if (this.useMemory) {
      return this.memoryFallback.getItem(key)
    }
    try {
      return await AsyncStorage.getItem(key)
    } catch (err: any) {
      if (
        err?.message?.includes('Native module is null') ||
        err?.message?.includes('database is closed')
      ) {
        console.warn(
          'AsyncStorage native module is null, falling back to MemoryStorage.',
        )
        this.useMemory = true
        return this.memoryFallback.getItem(key)
      }
      throw err
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    if (this.useMemory) {
      return this.memoryFallback.setItem(key, value)
    }
    try {
      await AsyncStorage.setItem(key, value)
    } catch (err: any) {
      if (
        err?.message?.includes('Native module is null') ||
        err?.message?.includes('database is closed')
      ) {
        console.warn(
          'AsyncStorage native module is null, falling back to MemoryStorage.',
        )
        this.useMemory = true
        return this.memoryFallback.setItem(key, value)
      }
      throw err
    }
  }

  async removeItem(key: string): Promise<void> {
    if (this.useMemory) {
      return this.memoryFallback.removeItem(key)
    }
    try {
      await AsyncStorage.removeItem(key)
    } catch (err: any) {
      if (
        err?.message?.includes('Native module is null') ||
        err?.message?.includes('database is closed')
      ) {
        console.warn(
          'AsyncStorage native module is null, falling back to MemoryStorage.',
        )
        this.useMemory = true
        return this.memoryFallback.removeItem(key)
      }
      throw err
    }
  }
}

const resilientStorage = new ResilientStorage()

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: resilientStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})
