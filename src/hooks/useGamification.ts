import { useState, useEffect, useCallback, useRef } from 'react'
import type { GamificationState, GamificationEvent } from '../core/types'
import { GamificationEngine, type EngineConfig } from '../core/engine'

interface UseGamificationReturn {
  state: GamificationState | null
  loading: boolean
  awardPoints: (points: number, reason: string, metadata?: Record<string, unknown>) => Promise<void>
  deductPoints: (points: number, reason: string) => Promise<void>
  recordActivity: () => Promise<void>
  reset: () => Promise<void>
  lastEvent: GamificationEvent | null
}

export function useGamification(config: EngineConfig): UseGamificationReturn {
  const engineRef = useRef<GamificationEngine | null>(null)
  const [state, setState] = useState<GamificationState | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastEvent, setLastEvent] = useState<GamificationEvent | null>(null)

  useEffect(() => {
    const engine = new GamificationEngine(config)
    engineRef.current = engine

    const unsubscribe = engine.on((event) => {
      setLastEvent(event)
      engine.getState().then(setState)
    })

    engine.waitUntilReady().then(async () => {
      const s = await engine.getState()
      setState(s)
      setLoading(false)
    })

    return () => {
      unsubscribe()
      engineRef.current = null
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.userId])

  const awardPoints = useCallback(async (
    points: number,
    reason: string,
    metadata?: Record<string, unknown>
  ) => {
    if (!engineRef.current) return
    const s = await engineRef.current.awardPoints(points, reason, metadata)
    setState(s)
  }, [])

  const deductPoints = useCallback(async (points: number, reason: string) => {
    if (!engineRef.current) return
    const s = await engineRef.current.deductPoints(points, reason)
    setState(s)
  }, [])

  const recordActivity = useCallback(async () => {
    if (!engineRef.current) return
    const s = await engineRef.current.recordActivity()
    setState(s)
  }, [])

  const reset = useCallback(async () => {
    if (!engineRef.current) return
    await engineRef.current.reset()
    const s = await engineRef.current.getState()
    setState(s)
  }, [])

  return { state, loading, awardPoints, deductPoints, recordActivity, reset, lastEvent }
}
