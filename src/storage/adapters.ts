import type { StorageAdapter, GamificationState } from '../core/types'

// ─── In-memory (testing / server-side) ────────────────────────────────────────

export class MemoryAdapter implements StorageAdapter {
  private store = new Map<string, GamificationState>()

  async get(userId: string): Promise<GamificationState | null> {
    return this.store.get(userId) ?? null
  }

  async set(userId: string, state: GamificationState): Promise<void> {
    this.store.set(userId, state)
  }

  // Useful in tests
  clear(): void {
    this.store.clear()
  }

  snapshot(): Map<string, GamificationState> {
    return new Map(this.store)
  }
}

// ─── localStorage (browser) ───────────────────────────────────────────────────

export class LocalStorageAdapter implements StorageAdapter {
  private prefix: string

  constructor(prefix = 'gamification') {
    this.prefix = prefix
  }

  private key(userId: string): string {
    return `${this.prefix}:${userId}`
  }

  async get(userId: string): Promise<GamificationState | null> {
    try {
      const raw = localStorage.getItem(this.key(userId))
      return raw ? (JSON.parse(raw) as GamificationState) : null
    } catch {
      return null
    }
  }

  async set(userId: string, state: GamificationState): Promise<void> {
    localStorage.setItem(this.key(userId), JSON.stringify(state))
  }
}

// ─── AsyncStorage (React Native) ──────────────────────────────────────────────
// Pass in AsyncStorage from @react-native-async-storage/async-storage
// so this package has no hard dependency on it

interface AsyncStorageLike {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
}

export class AsyncStorageAdapter implements StorageAdapter {
  private storage: AsyncStorageLike
  private prefix: string

  constructor(asyncStorage: AsyncStorageLike, prefix = 'gamification') {
    this.storage = asyncStorage
    this.prefix = prefix
  }

  private key(userId: string): string {
    return `${this.prefix}:${userId}`
  }

  async get(userId: string): Promise<GamificationState | null> {
    try {
      const raw = await this.storage.getItem(this.key(userId))
      return raw ? (JSON.parse(raw) as GamificationState) : null
    } catch {
      return null
    }
  }

  async set(userId: string, state: GamificationState): Promise<void> {
    await this.storage.setItem(this.key(userId), JSON.stringify(state))
  }
}
