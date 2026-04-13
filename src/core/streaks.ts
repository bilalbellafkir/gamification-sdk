import type { StreakDefinition, StreakState } from './types'

export function createStreakState(): StreakState {
  return { current: 0, longest: 0, lastActivityAt: null, milestoneReached: null }
}

export function recordActivity(
  state: StreakState,
  definition: StreakDefinition,
  now = Date.now()
): { state: StreakState; milestoneHit: number | null; streakBroken: boolean } {
  const windowMs = definition.windowHours * 60 * 60 * 1000

  if (state.lastActivityAt === null) {
    // First ever activity
    const newState = incrementStreak(state, definition, now)
    return { state: newState, milestoneHit: checkMilestone(newState.current, definition), streakBroken: false }
  }

  const elapsed = now - state.lastActivityAt

  if (elapsed < windowMs) {
    // Activity within the same window — update timestamp but don't increment
    return {
      state: { ...state, lastActivityAt: now, milestoneReached: null },
      milestoneHit: null,
      streakBroken: false,
    }
  }

  if (elapsed <= windowMs * 2) {
    // Next window — streak continues
    const newState = incrementStreak(state, definition, now)
    return { state: newState, milestoneHit: checkMilestone(newState.current, definition), streakBroken: false }
  }

  // Streak broken — reset
  const newState: StreakState = {
    current: 1,
    longest: Math.max(state.longest, state.current),
    lastActivityAt: now,
    milestoneReached: null,
  }
  return { state: newState, milestoneHit: null, streakBroken: true }
}

function incrementStreak(state: StreakState, def: StreakDefinition, now: number): StreakState {
  const next = state.current + 1
  return {
    current: next,
    longest: Math.max(state.longest, next),
    lastActivityAt: now,
    milestoneReached: checkMilestone(next, def),
  }
}

function checkMilestone(current: number, def: StreakDefinition): number | null {
  return def.milestones.includes(current) ? current : null
}

export function isStreakAlive(state: StreakState, definition: StreakDefinition, now = Date.now()): boolean {
  if (state.lastActivityAt === null) return false
  const windowMs = definition.windowHours * 60 * 60 * 1000
  return now - state.lastActivityAt <= windowMs * 2
}

// ─── Default streak definition ────────────────────────────────────────────────

export const dailyStreak: StreakDefinition = {
  id: 'daily',
  name: 'Daily streak',
  windowHours: 24,
  milestones: [3, 7, 14, 30, 60, 100],
}
