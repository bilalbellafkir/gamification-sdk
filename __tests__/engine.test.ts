import { GamificationEngine } from '../src/core/engine'
import { MemoryAdapter } from '../src/storage/adapters'
import { buildLeaderboard } from '../src/core/leaderboard'
import { isStreakAlive } from '../src/core/streaks'

function makeEngine(userId = 'user-1') {
  return new GamificationEngine({
    userId,
    storage: new MemoryAdapter(),
  })
}

// ─── Points ──────────────────────────────────────────────────────────────────

describe('Points', () => {
  it('starts at zero', async () => {
    const engine = makeEngine()
    await engine.waitUntilReady()
    const state = await engine.getState()
    expect(state.points.total).toBe(0)
  })

  it('awards points and records history', async () => {
    const engine = makeEngine()
    await engine.awardPoints(50, 'completed task')
    const state = await engine.getState()
    expect(state.points.total).toBe(50)
    expect(state.points.history).toHaveLength(1)
    expect(state.points.history[0].reason).toBe('completed task')
  })

  it('accumulates multiple awards', async () => {
    const engine = makeEngine()
    await engine.awardPoints(10, 'a')
    await engine.awardPoints(20, 'b')
    await engine.awardPoints(30, 'c')
    const state = await engine.getState()
    expect(state.points.total).toBe(60)
    expect(state.points.history).toHaveLength(3)
  })

  it('deducts points', async () => {
    const engine = makeEngine()
    await engine.awardPoints(100, 'initial')
    await engine.deductPoints(30, 'redeemed')
    const state = await engine.getState()
    expect(state.points.total).toBe(70)
  })

  it('throws when deducting more than available', async () => {
    const engine = makeEngine()
    await engine.awardPoints(10, 'initial')
    await expect(engine.deductPoints(50, 'too much')).rejects.toThrow('Insufficient points')
  })

  it('throws for non-positive award', async () => {
    const engine = makeEngine()
    await expect(engine.awardPoints(0, 'zero')).rejects.toThrow()
    await expect(engine.awardPoints(-5, 'negative')).rejects.toThrow()
  })
})

// ─── Badges ──────────────────────────────────────────────────────────────────

describe('Badges', () => {
  it('awards built-in badge when condition is met', async () => {
    const engine = makeEngine()
    await engine.awardPoints(1, 'first')
    const state = await engine.getState()
    expect(state.badges.some(b => b.badgeId === 'first_points')).toBe(true)
  })

  it('awards century badge at 100 points', async () => {
    const engine = makeEngine()
    await engine.awardPoints(100, 'century')
    const state = await engine.getState()
    expect(state.badges.some(b => b.badgeId === 'century')).toBe(true)
  })

  it('does not award the same badge twice', async () => {
    const engine = makeEngine()
    await engine.awardPoints(1, 'a')
    await engine.awardPoints(1, 'b')
    const state = await engine.getState()
    const firstPointsBadges = state.badges.filter(b => b.badgeId === 'first_points')
    expect(firstPointsBadges).toHaveLength(1)
  })

  it('supports custom badge definitions', async () => {
    const engine = new GamificationEngine({
      userId: 'user-custom',
      storage: new MemoryAdapter(),
      useBuiltInBadges: false,
      badges: [{
        id: 'custom_10',
        name: 'Ten',
        description: '10 points',
        tier: 'bronze',
        condition: ctx => ctx.points.total >= 10,
      }],
    })
    await engine.awardPoints(10, 'custom')
    const state = await engine.getState()
    expect(state.badges.some(b => b.badgeId === 'custom_10')).toBe(true)
    expect(state.badges.some(b => b.badgeId === 'first_points')).toBe(false)
  })
})

// ─── Streaks ─────────────────────────────────────────────────────────────────

describe('Streaks', () => {
  const DAY = 24 * 60 * 60 * 1000

  it('starts with streak 0', async () => {
    const engine = makeEngine()
    await engine.waitUntilReady()
    const state = await engine.getState()
    expect(state.streak.current).toBe(0)
  })

  it('increments streak on first activity', async () => {
    const engine = makeEngine()
    await engine.recordActivity()
    const state = await engine.getState()
    expect(state.streak.current).toBe(1)
  })

  it('continues streak on next day activity', async () => {
    const engine = makeEngine()
    const now = Date.now()
    await engine.recordActivity(now)
    await engine.recordActivity(now + DAY + 1000)
    const state = await engine.getState()
    expect(state.streak.current).toBe(2)
  })

  it('resets streak after missing a day', async () => {
    const engine = makeEngine()
    const now = Date.now()
    await engine.recordActivity(now)
    await engine.recordActivity(now + DAY * 3)
    const state = await engine.getState()
    expect(state.streak.current).toBe(1)
    expect(state.streak.longest).toBe(1)
  })

  it('tracks longest streak', async () => {
    const engine = makeEngine()
    const now = Date.now()
    await engine.recordActivity(now)
    await engine.recordActivity(now + DAY)
    await engine.recordActivity(now + DAY * 2)
    await engine.recordActivity(now + DAY * 10) // break
    const state = await engine.getState()
    expect(state.streak.longest).toBe(3)
    expect(state.streak.current).toBe(1)
  })

  it('does not double-count activity in same window', async () => {
    const engine = makeEngine()
    const now = Date.now()
    await engine.recordActivity(now)
    await engine.recordActivity(now + 1000)
    await engine.recordActivity(now + 2000)
    const state = await engine.getState()
    expect(state.streak.current).toBe(1)
  })

  it('awards streak badge at milestone', async () => {
    const engine = makeEngine()
    const now = Date.now()
    for (let i = 0; i < 3; i++) {
      await engine.recordActivity(now + DAY * i)
    }
    const state = await engine.getState()
    expect(state.badges.some(b => b.badgeId === 'streak_3')).toBe(true)
  })
})

// ─── Events ───────────────────────────────────────────────────────────────────

describe('Events', () => {
  it('emits points_added event', async () => {
    const engine = makeEngine()
    const events: string[] = []
    engine.on(e => events.push(e.type))
    await engine.awardPoints(10, 'test')
    expect(events).toContain('points_added')
  })

  it('emits badge_earned event', async () => {
    const engine = makeEngine()
    const badgeEvents: string[] = []
    engine.on(e => {
      if (e.type === 'badge_earned') badgeEvents.push((e.payload as { badgeId: string }).badgeId)
    })
    await engine.awardPoints(1, 'trigger badge')
    expect(badgeEvents).toContain('first_points')
  })

  it('unsubscribes correctly', async () => {
    const engine = makeEngine()
    const events: string[] = []
    const off = engine.on(e => events.push(e.type))
    off()
    await engine.awardPoints(10, 'after unsub')
    expect(events).toHaveLength(0)
  })
})

// ─── Leaderboard ──────────────────────────────────────────────────────────────

describe('Leaderboard', () => {
  it('ranks users by points descending', async () => {
    const makeState = async (userId: string, points: number) => {
      const engine = new GamificationEngine({ userId, storage: new MemoryAdapter() })
      await engine.awardPoints(points, 'seed')
      return engine.getState()
    }

    const [s1, s2, s3] = await Promise.all([
      makeState('u1', 300),
      makeState('u2', 100),
      makeState('u3', 200),
    ])

    const board = buildLeaderboard([
      { userId: 'u1', displayName: 'Alice', state: s1 },
      { userId: 'u2', displayName: 'Bob', state: s2 },
      { userId: 'u3', displayName: 'Carol', state: s3 },
    ])

    expect(board[0].userId).toBe('u1')
    expect(board[1].userId).toBe('u3')
    expect(board[2].userId).toBe('u2')
    expect(board.map(e => e.rank)).toEqual([1, 2, 3])
  })
})

// ─── Reset ────────────────────────────────────────────────────────────────────

describe('Reset', () => {
  it('clears all state', async () => {
    const engine = makeEngine()
    await engine.awardPoints(500, 'lots')
    await engine.recordActivity()
    await engine.reset()
    const state = await engine.getState()
    expect(state.points.total).toBe(0)
    expect(state.badges).toHaveLength(0)
    expect(state.streak.current).toBe(0)
  })
})
