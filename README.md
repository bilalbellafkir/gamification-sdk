# @bilalbellafkir/gamification-sdk

A lightweight, framework-agnostic gamification engine for JavaScript and TypeScript apps. Add points, badges, streaks, and leaderboards to any web or React Native application in minutes.

![npm](https://img.shields.io/npm/v/@bilalbellafkir/gamification-sdk)
![CI](https://github.com/bilalbellafkir/gamification-sdk/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## Features

- **Points** — award, deduct, and track full transaction history
- **Badges** — define custom conditions, 8 built-in badges included
- **Streaks** — daily or custom windows, milestones, longest-streak tracking
- **Leaderboard** — rank any set of users by points, badges, and streak
- **Events** — subscribe to `points_added`, `badge_earned`, `streak_updated`, `milestone_reached`
- **Storage adapters** — Memory, localStorage (browser), AsyncStorage (React Native) — or bring your own
- **React hook** — `useGamification` for drop-in React / React Native integration
- **Zero hard dependencies** — React and React Native are optional peer deps

---

## Installation

```bash
npm install @bilalbellafkir/gamification-sdk
```

---

## Quick start

```typescript
import { GamificationEngine, MemoryAdapter } from '@bilalbellafkir/gamification-sdk'

const engine = new GamificationEngine({
  userId: 'user-123',
  storage: new MemoryAdapter(),
})

await engine.waitUntilReady()

// Award points
await engine.awardPoints(50, 'completed a task')

// Record daily activity (streak tracking)
await engine.recordActivity()

// Read state
const state = await engine.getState()
console.log(state.points.total)   // 50
console.log(state.badges)         // [{ badgeId: 'first_points', ... }]
console.log(state.streak.current) // 1
```

---

## React hook

```tsx
import { useGamification, LocalStorageAdapter } from '@bilalbellafkir/gamification-sdk'

const storage = new LocalStorageAdapter()

function App() {
  const { state, awardPoints, recordActivity, lastEvent } = useGamification({
    userId: 'user-123',
    storage,
  })

  // Show toast when a badge is earned
  useEffect(() => {
    if (lastEvent?.type === 'badge_earned') {
      const badge = lastEvent.payload as EarnedBadge
      showToast(`🏅 Badge earned: ${badge.name}`)
    }
  }, [lastEvent])

  return (
    <button onClick={() => awardPoints(10, 'button clicked')}>
      +10 points (total: {state?.points.total ?? 0})
    </button>
  )
}
```

---

## React Native (AsyncStorage)

```typescript
import AsyncStorage from '@react-native-async-storage/async-storage'
import { GamificationEngine, AsyncStorageAdapter } from '@bilalbellafkir/gamification-sdk'

const engine = new GamificationEngine({
  userId: 'user-123',
  storage: new AsyncStorageAdapter(AsyncStorage),
})
```

---

## Custom badges

```typescript
import { GamificationEngine, MemoryAdapter } from '@bilalbellafkir/gamification-sdk'

const engine = new GamificationEngine({
  userId: 'user-123',
  storage: new MemoryAdapter(),
  badges: [
    {
      id: 'power_user',
      name: 'Power User',
      description: 'Earned 1000 points in a single day',
      icon: '⚡',
      tier: 'gold',
      condition: (ctx) => {
        const DAY_MS = 24 * 60 * 60 * 1000
        const todayPoints = ctx.points.history
          .filter(tx => tx.timestamp > Date.now() - DAY_MS && tx.points > 0)
          .reduce((sum, tx) => sum + tx.points, 0)
        return todayPoints >= 1000
      },
    },
  ],
})
```

---

## Custom streak window

```typescript
const engine = new GamificationEngine({
  userId: 'user-123',
  storage: new MemoryAdapter(),
  streak: {
    id: 'weekly',
    name: 'Weekly streak',
    windowHours: 168,          // 7 days
    milestones: [4, 8, 12],   // 4 weeks, 8 weeks, 12 weeks
  },
})
```

---

## Leaderboard

```typescript
import { buildLeaderboard, getTopN } from '@bilalbellafkir/gamification-sdk'

// Fetch states for all users from your backend
const users = await Promise.all(
  userIds.map(async (userId) => ({
    userId,
    displayName: await getDisplayName(userId),
    state: await engine.getState(),
  }))
)

const leaderboard = buildLeaderboard(users)
const top10 = getTopN(leaderboard, 10)

// [{ rank: 1, userId: '...', displayName: 'Alice', points: 1200, badges: 5, streak: 14 }, ...]
```

---

## Events

```typescript
const off = engine.on((event) => {
  switch (event.type) {
    case 'points_added':
      console.log('Points added:', event.payload)
      break
    case 'badge_earned':
      console.log('Badge earned:', event.payload)
      break
    case 'streak_updated':
      console.log('Streak:', event.payload)
      break
    case 'milestone_reached':
      console.log('Milestone hit:', event.payload)
      break
  }
})

// Unsubscribe
off()
```

---

## Storage adapters

| Adapter | Use case |
|---|---|
| `MemoryAdapter` | Testing, server-side (ephemeral) |
| `LocalStorageAdapter` | Browser apps |
| `AsyncStorageAdapter` | React Native |
| Custom | Implement `StorageAdapter` interface for Redis, PostgreSQL, etc. |

### Custom storage adapter

```typescript
import type { StorageAdapter, GamificationState } from '@bilalbellafkir/gamification-sdk'

class RedisAdapter implements StorageAdapter {
  async get(userId: string): Promise<GamificationState | null> {
    const raw = await redis.get(`gamification:${userId}`)
    return raw ? JSON.parse(raw) : null
  }

  async set(userId: string, state: GamificationState): Promise<void> {
    await redis.set(`gamification:${userId}`, JSON.stringify(state))
  }
}
```

---

## API reference

### `GamificationEngine`

| Method | Description |
|---|---|
| `waitUntilReady()` | Resolves when state is loaded from storage |
| `awardPoints(points, reason, metadata?)` | Add points and evaluate badges |
| `deductPoints(points, reason)` | Remove points (throws if insufficient) |
| `recordActivity(now?)` | Record streak activity |
| `getState()` | Get current full state |
| `reset()` | Clear all points, badges, and streak |
| `on(listener)` | Subscribe to events — returns unsubscribe function |

---

## Running tests

```bash
npm test
```

---

## License

MIT
