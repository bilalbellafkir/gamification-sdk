import type {
  GamificationState, GamificationEvent, EventListener,
  BadgeDefinition, StreakDefinition, StorageAdapter,
  EvaluationContext,
} from './types'
import { createPointsState, addPoints, subtractPoints } from './points'
import { evaluateBadges, builtInBadges } from './badges'
import { createStreakState, recordActivity, dailyStreak } from './streaks'

export interface EngineConfig {
  userId: string
  storage: StorageAdapter
  badges?: BadgeDefinition[]           // custom badges (merged with built-ins)
  streak?: StreakDefinition            // custom streak definition
  useBuiltInBadges?: boolean           // default: true
}

export class GamificationEngine {
  private state: GamificationState
  private config: Required<EngineConfig>
  private listeners: EventListener[] = []
  private ready: Promise<void>

  constructor(config: EngineConfig) {
    this.config = {
      badges: config.badges ?? [],
      streak: config.streak ?? dailyStreak,
      useBuiltInBadges: config.useBuiltInBadges ?? true,
      ...config,
    }

    this.state = this.defaultState(config.userId)
    this.ready = this.load()
  }

  // ─── Lifecycle ─────────────────────────────────────────────────────────────

  private async load(): Promise<void> {
    const stored = await this.config.storage.get(this.config.userId)
    if (stored) this.state = stored
  }

  private async save(): Promise<void> {
    this.state = { ...this.state, updatedAt: Date.now() }
    await this.config.storage.set(this.config.userId, this.state)
  }

  async waitUntilReady(): Promise<void> {
    return this.ready
  }

  // ─── Points ────────────────────────────────────────────────────────────────

  async awardPoints(
    points: number,
    reason: string,
    metadata?: Record<string, unknown>
  ): Promise<GamificationState> {
    await this.ready
    const { state: newPoints, transaction } = addPoints(this.state.points, points, reason, metadata)
    this.state = { ...this.state, points: newPoints }

    this.emit({ type: 'points_added', payload: transaction, timestamp: Date.now() })
    await this.evaluateAndSave()
    return this.state
  }

  async deductPoints(points: number, reason: string): Promise<GamificationState> {
    await this.ready
    const { state: newPoints, transaction } = subtractPoints(this.state.points, points, reason)
    this.state = { ...this.state, points: newPoints }

    this.emit({ type: 'points_added', payload: transaction, timestamp: Date.now() })
    await this.save()
    return this.state
  }

  // ─── Streaks ───────────────────────────────────────────────────────────────

  async recordActivity(now?: number): Promise<GamificationState> {
    await this.ready
    const { state: newStreak, milestoneHit, streakBroken } = recordActivity(
      this.state.streak,
      this.config.streak,
      now
    )
    this.state = { ...this.state, streak: newStreak }

    this.emit({ type: 'streak_updated', payload: { streak: newStreak, streakBroken }, timestamp: Date.now() })

    if (milestoneHit !== null) {
      this.emit({ type: 'milestone_reached', payload: { streak: milestoneHit }, timestamp: Date.now() })
    }

    await this.evaluateAndSave()
    return this.state
  }

  // ─── Badges ────────────────────────────────────────────────────────────────

  private getBadgeDefinitions(): BadgeDefinition[] {
    const custom = this.config.badges
    const builtin = this.config.useBuiltInBadges ? builtInBadges : []
    // Custom badges take priority — dedupe by id
    const customIds = new Set(custom.map(b => b.id))
    return [...custom, ...builtin.filter(b => !customIds.has(b.id))]
  }

  private async evaluateAndSave(): Promise<void> {
    const ctx: EvaluationContext = {
      points: this.state.points,
      badges: this.state.badges,
      streak: this.state.streak,
      userId: this.state.userId,
    }

    const newBadges = evaluateBadges(this.getBadgeDefinitions(), this.state.badges, ctx)

    if (newBadges.length > 0) {
      this.state = { ...this.state, badges: [...this.state.badges, ...newBadges] }
      for (const badge of newBadges) {
        this.emit({ type: 'badge_earned', payload: badge, timestamp: Date.now() })
      }
    }

    await this.save()
  }

  // ─── State ─────────────────────────────────────────────────────────────────

  async getState(): Promise<GamificationState> {
    await this.ready
    return this.state
  }

  async reset(): Promise<void> {
    await this.ready
    this.state = this.defaultState(this.config.userId)
    await this.save()
  }

  // ─── Events ────────────────────────────────────────────────────────────────

  on(listener: EventListener): () => void {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener)
    }
  }

  private emit(event: GamificationEvent): void {
    for (const listener of this.listeners) {
      try { listener(event) } catch { /* never let a listener crash the engine */ }
    }
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private defaultState(userId: string): GamificationState {
    return {
      userId,
      points: createPointsState(),
      badges: [],
      streak: createStreakState(),
      updatedAt: Date.now(),
    }
  }
}
