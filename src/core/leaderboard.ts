import type { GamificationState, LeaderboardEntry } from '../core/types'

export function buildLeaderboard(
  users: Array<{ userId: string; displayName: string; state: GamificationState }>
): LeaderboardEntry[] {
  return users
    .map(u => ({
      userId: u.userId,
      displayName: u.displayName,
      points: u.state.points.total,
      badges: u.state.badges.length,
      streak: u.state.streak.current,
      rank: 0,
    }))
    .sort((a, b) => b.points - a.points || b.streak - a.streak)
    .map((entry, i) => ({ ...entry, rank: i + 1 }))
}

export function getUserRank(
  leaderboard: LeaderboardEntry[],
  userId: string
): LeaderboardEntry | null {
  return leaderboard.find(e => e.userId === userId) ?? null
}

export function getTopN(leaderboard: LeaderboardEntry[], n: number): LeaderboardEntry[] {
  return leaderboard.slice(0, n)
}
