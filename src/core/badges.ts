import type { BadgeDefinition, EarnedBadge, EvaluationContext } from './types'

export function evaluateBadges(
  definitions: BadgeDefinition[],
  alreadyEarned: EarnedBadge[],
  ctx: EvaluationContext
): EarnedBadge[] {
  const earnedIds = new Set(alreadyEarned.map(b => b.badgeId))
  const newBadges: EarnedBadge[] = []

  for (const def of definitions) {
    if (earnedIds.has(def.id)) continue

    try {
      if (def.condition(ctx)) {
        newBadges.push({
          badgeId: def.id,
          name: def.name,
          description: def.description,
          icon: def.icon,
          tier: def.tier,
          earnedAt: Date.now(),
        })
      }
    } catch {
      // Badge condition errors should never crash the engine
    }
  }

  return newBadges
}

export function hasBadge(earned: EarnedBadge[], badgeId: string): boolean {
  return earned.some(b => b.badgeId === badgeId)
}

export function getBadgesByTier(earned: EarnedBadge[]) {
  return {
    bronze:   earned.filter(b => b.tier === 'bronze'),
    silver:   earned.filter(b => b.tier === 'silver'),
    gold:     earned.filter(b => b.tier === 'gold'),
    platinum: earned.filter(b => b.tier === 'platinum'),
  }
}

// ─── Built-in badge definitions ───────────────────────────────────────────────

export const builtInBadges: BadgeDefinition[] = [
  {
    id: 'first_points',
    name: 'First Steps',
    description: 'Earned your first points',
    icon: '🌱',
    tier: 'bronze',
    condition: ctx => ctx.points.total >= 1,
  },
  {
    id: 'century',
    name: 'Century',
    description: 'Reached 100 points',
    icon: '💯',
    tier: 'bronze',
    condition: ctx => ctx.points.total >= 100,
  },
  {
    id: 'five_hundred',
    name: 'High Roller',
    description: 'Reached 500 points',
    icon: '🔥',
    tier: 'silver',
    condition: ctx => ctx.points.total >= 500,
  },
  {
    id: 'thousand',
    name: 'Grand',
    description: 'Reached 1,000 points',
    icon: '⭐',
    tier: 'gold',
    condition: ctx => ctx.points.total >= 1000,
  },
  {
    id: 'streak_3',
    name: 'Hat Trick',
    description: 'Maintained a 3-day streak',
    icon: '📅',
    tier: 'bronze',
    condition: ctx => ctx.streak.current >= 3,
  },
  {
    id: 'streak_7',
    name: 'Week Warrior',
    description: 'Maintained a 7-day streak',
    icon: '🗓',
    tier: 'silver',
    condition: ctx => ctx.streak.current >= 7,
  },
  {
    id: 'streak_30',
    name: 'Dedicated',
    description: 'Maintained a 30-day streak',
    icon: '🏆',
    tier: 'platinum',
    condition: ctx => ctx.streak.current >= 30,
  },
  {
    id: 'badge_collector',
    name: 'Badge Collector',
    description: 'Earned 5 or more badges',
    icon: '🎖',
    tier: 'gold',
    condition: ctx => ctx.badges.length >= 5,
  },
]
