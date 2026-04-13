// ─── Points ──────────────────────────────────────────────────────────────────

export interface PointTransaction {
  id: string
  points: number
  reason: string
  metadata?: Record<string, unknown>
  timestamp: number
}

export interface PointsState {
  total: number
  history: PointTransaction[]
}

// ─── Badges ──────────────────────────────────────────────────────────────────

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'platinum'

export interface BadgeDefinition {
  id: string
  name: string
  description: string
  icon?: string
  tier: BadgeTier
  condition: (ctx: EvaluationContext) => boolean
}

export interface EarnedBadge {
  badgeId: string
  name: string
  description: string
  icon?: string
  tier: BadgeTier
  earnedAt: number
}

// ─── Streaks ─────────────────────────────────────────────────────────────────

export interface StreakDefinition {
  id: string
  name: string
  windowHours: number          // how long the streak window is (e.g. 24 for daily)
  milestones: number[]         // streak lengths that trigger events (e.g. [3, 7, 30])
}

export interface StreakState {
  current: number
  longest: number
  lastActivityAt: number | null
  milestoneReached: number | null
}

// ─── Leaderboard ─────────────────────────────────────────────────────────────

export interface LeaderboardEntry {
  userId: string
  displayName: string
  points: number
  rank: number
  badges: number
  streak: number
}

// ─── Engine ──────────────────────────────────────────────────────────────────

export interface EvaluationContext {
  points: PointsState
  badges: EarnedBadge[]
  streak: StreakState
  userId: string
}

export interface GamificationState {
  userId: string
  points: PointsState
  badges: EarnedBadge[]
  streak: StreakState
  updatedAt: number
}

export interface GamificationEvent {
  type: 'points_added' | 'badge_earned' | 'streak_updated' | 'milestone_reached'
  payload: unknown
  timestamp: number
}

export type EventListener = (event: GamificationEvent) => void

// ─── Storage adapter (bring your own) ────────────────────────────────────────

export interface StorageAdapter {
  get(userId: string): Promise<GamificationState | null>
  set(userId: string, state: GamificationState): Promise<void>
}
