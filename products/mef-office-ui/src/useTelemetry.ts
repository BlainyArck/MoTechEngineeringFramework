import { useEffect, useState } from 'react'

export type AgentState = 'idle' | 'processing' | 'waiting' | 'error' | 'success'

export type WorkflowStage =
  | 'BACKLOG'
  | 'SPECIFICATION'
  | 'ARCHITECTURE'
  | 'READY'
  | 'IN_PROGRESS'
  | 'REVIEW'
  | 'TESTING'
  | 'HOMOLOGATION'
  | 'DONE'

export interface TelemetryEvent {
  eventId: string
  timestamp: string
  sessionId?: string
  agentId: string
  state: AgentState
  currentActivity?: string
  currentTask?: string
  workflowStage: WorkflowStage
  metadata?: {
    riskLevel?: 'R0' | 'R1' | 'R2' | 'R3' | 'R4'
    requiresHumanApproval?: boolean
    toolName?: string
    targetFile?: string
  }
}

export interface AgentSnapshot {
  agentId: string
  state: AgentState
  workflowStage: WorkflowStage
  currentTask?: string
}

export interface TelemetrySnapshot {
  agents: Record<string, AgentSnapshot>
  /** Estágio global reportado pelo MEF Pulse (`globalStage` no snapshot). */
  globalStage: WorkflowStage
  /** Último estágio recebido via evento de telemetria do orquestrador. */
  workflowStage: WorkflowStage
  lastEvent?: TelemetryEvent
}

export const AGENT_IDS = [
  'mef-orchestrator',
  'product-analyst',
  'software-architect',
  'engineering-planner',
  'developer',
  'qa-engineer',
  'security-auditor',
  'technical-reviewer'
] as const

const STREAM_URL = 'http://localhost:3333/stream'
const INITIAL_STATE: AgentState = 'idle'
const INITIAL_STAGE: WorkflowStage = 'BACKLOG'

function buildInitialAgents(): Record<string, AgentSnapshot> {
  return Object.fromEntries(
    AGENT_IDS.map((agentId) => [
      agentId,
      { agentId, state: INITIAL_STATE, workflowStage: INITIAL_STAGE }
    ])
  )
}

function normalizeSnapshot(raw: unknown): TelemetrySnapshot | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>

  const agents: Record<string, AgentSnapshot> = buildInitialAgents()
  const sourceAgents = data.agents

  if (sourceAgents && typeof sourceAgents === 'object' && !Array.isArray(sourceAgents)) {
    for (const [key, value] of Object.entries(sourceAgents as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue
      const agent = value as Record<string, unknown>
      if (typeof agent.state !== 'string') continue
      agents[key] = {
        agentId: key,
        state: agent.state as AgentState,
        workflowStage: (agent.workflowStage as WorkflowStage) || INITIAL_STAGE,
        currentTask: typeof agent.currentTask === 'string' ? agent.currentTask : undefined
      }
    }
  }

  const globalStage =
    typeof data.globalStage === 'string'
      ? (data.globalStage as WorkflowStage)
      : typeof data.workflowStage === 'string'
        ? (data.workflowStage as WorkflowStage)
        : agents['mef-orchestrator']?.workflowStage || INITIAL_STAGE

  return {
    agents,
    globalStage,
    workflowStage: globalStage,
    lastEvent: data.lastEvent as TelemetryEvent | undefined
  }
}

function normalizeEvent(raw: unknown): TelemetryEvent | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (
    typeof data.agentId !== 'string' ||
    typeof data.state !== 'string' ||
    typeof data.workflowStage !== 'string'
  ) {
    return null
  }
  return data as unknown as TelemetryEvent
}

export interface UseTelemetryResult {
  snapshot: TelemetrySnapshot
  connected: boolean
}

/**
 * Conecta ao SSE do MEF Pulse e mantém o estado de todos os agentes.
 * Reconecta automaticamente em caso de queda do MEF Pulse.
 */
export function useTelemetry(): UseTelemetryResult {
  const [snapshot, setSnapshot] = useState<TelemetrySnapshot>(() => ({
    agents: buildInitialAgents(),
    globalStage: INITIAL_STAGE,
    workflowStage: INITIAL_STAGE
  }))
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    let source: EventSource | null = null
    let retryTimer: number | undefined
    let disposed = false

    const connect = () => {
      if (disposed) return
      source = new EventSource(STREAM_URL)

      source.addEventListener('open', () => setConnected(true))

      source.addEventListener('snapshot', (event) => {
        try {
          const parsed = normalizeSnapshot(JSON.parse((event as MessageEvent).data))
          if (parsed) setSnapshot(parsed)
        } catch (err) {
          console.warn('[useTelemetry] Falha ao processar snapshot:', err)
        }
      })

      source.addEventListener('telemetry', (event) => {
        try {
          const telemetry = normalizeEvent(JSON.parse((event as MessageEvent).data))
          if (!telemetry) return
          setSnapshot((prev) => {
            const agents = {
              ...prev.agents,
              [telemetry.agentId]: {
                agentId: telemetry.agentId,
                state: telemetry.state,
                workflowStage: telemetry.workflowStage,
                currentTask: telemetry.currentTask
              }
            }
            return {
              agents,
              globalStage: prev.globalStage,
              workflowStage:
                telemetry.agentId === 'mef-orchestrator'
                  ? telemetry.workflowStage
                  : prev.workflowStage,
              lastEvent: telemetry
            }
          })
        } catch (err) {
          console.warn('[useTelemetry] Falha ao processar telemetry:', err)
        }
      })

      source.addEventListener('error', () => {
        setConnected(false)
        source?.close()
        source = null
        if (!disposed) {
          retryTimer = window.setTimeout(connect, 2000)
        }
      })
    }

    connect()

    return () => {
      disposed = true
      if (retryTimer !== undefined) window.clearTimeout(retryTimer)
      source?.close()
    }
  }, [])

  return { snapshot, connected }
}
