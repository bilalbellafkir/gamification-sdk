import type { PointsState, PointTransaction } from './types'

let txCounter = 0
function generateId(): string {
  return `tx_${Date.now()}_${++txCounter}`
}

export function createPointsState(): PointsState {
  return { total: 0, history: [] }
}

export function addPoints(
  state: PointsState,
  points: number,
  reason: string,
  metadata?: Record<string, unknown>
): { state: PointsState; transaction: PointTransaction } {
  if (points <= 0) throw new Error('Points must be a positive number')

  const transaction: PointTransaction = {
    id: generateId(),
    points,
    reason,
    metadata,
    timestamp: Date.now(),
  }

  const newState: PointsState = {
    total: state.total + points,
    history: [...state.history, transaction],
  }

  return { state: newState, transaction }
}

export function subtractPoints(
  state: PointsState,
  points: number,
  reason: string
): { state: PointsState; transaction: PointTransaction } {
  if (points <= 0) throw new Error('Points must be a positive number')
  if (state.total < points) throw new Error('Insufficient points')

  const transaction: PointTransaction = {
    id: generateId(),
    points: -points,
    reason,
    timestamp: Date.now(),
  }

  const newState: PointsState = {
    total: state.total - points,
    history: [...state.history, transaction],
  }

  return { state: newState, transaction }
}

export function getPointsInWindow(state: PointsState, windowMs: number): number {
  const since = Date.now() - windowMs
  return state.history
    .filter(tx => tx.timestamp >= since && tx.points > 0)
    .reduce((sum, tx) => sum + tx.points, 0)
}
