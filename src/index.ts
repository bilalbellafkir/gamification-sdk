// Engine
export { GamificationEngine } from './core/engine'
export type { EngineConfig } from './core/engine'

// Types
export type {
  GamificationState,
  GamificationEvent,
  EventListener,
  PointTransaction,
  PointsState,
  BadgeDefinition,
  BadgeTier,
  EarnedBadge,
  StreakDefinition,
  StreakState,
  LeaderboardEntry,
  EvaluationContext,
  StorageAdapter,
} from './core/types'

// Built-ins
export { builtInBadges, hasBadge, getBadgesByTier } from './core/badges'
export { dailyStreak, isStreakAlive } from './core/streaks'
export { getPointsInWindow } from './core/points'

// Leaderboard
export { buildLeaderboard, getUserRank, getTopN } from './core/leaderboard'

// Storage adapters
export { MemoryAdapter, LocalStorageAdapter, AsyncStorageAdapter } from './storage/adapters'

// React hook (optional peer dep)
export { useGamification } from './hooks/useGamification'
