import React from 'react'
import { Canvas } from '@react-three/fiber'
import TelemetryCanvas from './TelemetryCanvas'
import { useTelemetry, AGENT_IDS } from './useTelemetry'
import { AGENT_LABELS, STATE_COLORS } from './Station'

const APPROVAL_RISK_LEVELS = new Set(['R3', 'R4'])

const hudPanelStyle: React.CSSProperties = {
  position: 'absolute',
  top: 20,
  left: 20,
  zIndex: 10,
  width: 290,
  background: 'linear-gradient(160deg, rgba(0, 24, 38, 0.78), rgba(3, 10, 20, 0.72))',
  border: '1px solid rgba(0, 242, 255, 0.55)',
  boxShadow: '0 0 24px rgba(0, 242, 255, 0.12), inset 0 0 18px rgba(0, 242, 255, 0.05)',
  padding: '16px 18px',
  color: '#d8f7ff',
  borderRadius: 2,
  backdropFilter: 'blur(12px)',
  textTransform: 'uppercase',
  letterSpacing: '1.5px',
  fontFamily: "'Orbitron', 'Segoe UI', sans-serif"
}

const hudLabelStyle: React.CSSProperties = {
  fontSize: 9,
  color: 'rgba(143, 179, 217, 0.85)',
  letterSpacing: 2
}

export default function App() {
  const { snapshot, connected } = useTelemetry()
  const lastEvent = snapshot.lastEvent
  const requiresApproval = lastEvent?.metadata?.requiresHumanApproval === true
  const riskLevel = lastEvent?.metadata?.riskLevel
  const isHighRisk = riskLevel ? APPROVAL_RISK_LEVELS.has(riskLevel) : false
  const activeAgents = AGENT_IDS.map((id) => snapshot.agents[id]).filter(
    (agent) => agent && agent.state !== 'idle'
  )

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', background: '#040810', overflow: 'hidden' }}>
      <Canvas
        shadows
        orthographic
        camera={{ position: [14, 13, 14], zoom: 76, near: 0.1, far: 120 }}
      >
        <TelemetryCanvas />
      </Canvas>

      {/* HUD Cyberpunk / Corporativo — estritamente reativo ao MEF Pulse */}
      <div style={hudPanelStyle}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h1 style={{ fontSize: 14, margin: 0, color: '#00f2ff', letterSpacing: 2.5 }}>
            MEF COMMAND CENTER
          </h1>
          <span
            aria-label={connected ? 'Conectado ao MEF Pulse' : 'Desconectado do MEF Pulse'}
            title={connected ? 'Conectado ao MEF Pulse' : 'Desconectado do MEF Pulse'}
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: connected ? '#39ff88' : '#ff2d55',
              boxShadow: connected ? '0 0 10px #39ff88' : '0 0 10px #ff2d55',
              flexShrink: 0
            }}
          />
        </div>

        <div style={{ height: 1, background: 'rgba(0, 242, 255, 0.35)', margin: '12px 0' }} />

        <div style={hudLabelStyle}>ESTÁGIO GLOBAL (WORKFLOW STAGE)</div>
        <div style={{ fontSize: 16, color: '#00f2ff', marginTop: 4, fontWeight: 700 }}>
          {snapshot.workflowStage}
        </div>
        <div style={{ fontSize: 9, color: 'rgba(143, 179, 217, 0.7)', marginTop: 2 }}>
          {connected ? 'TELEMETRIA SSE ATIVA' : 'AGUARDANDO MEF PULSE 127.0.0.1:3333'}
        </div>

        <div style={{ height: 1, background: 'rgba(0, 242, 255, 0.2)', margin: '12px 0' }} />

        <div style={hudLabelStyle}>AGENTES ATIVOS ({activeAgents.length}/{AGENT_IDS.length})</div>
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
          {activeAgents.length === 0 ? (
            <div style={{ fontSize: 10, color: 'rgba(143, 179, 217, 0.7)' }}>
              &gt; NENHUM AGENTE ATIVO
            </div>
          ) : (
            activeAgents.map((agent) => {
              const agentColor = STATE_COLORS[agent.state] || STATE_COLORS.idle
              return (
                <div
                  key={agent.agentId}
                  style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 10 }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: agentColor,
                      boxShadow: `0 0 7px ${agentColor}`,
                      flexShrink: 0
                    }}
                  />
                  <span style={{ color: '#d8f7ff', flex: 1 }}>
                    {AGENT_LABELS[agent.agentId] || agent.agentId}
                  </span>
                  <span style={{ color: agentColor, fontSize: 9 }}>{agent.state}</span>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Painel condicional de aprovação humana R3/R4 — apenas quando o último evento exige */}
      {requiresApproval && (
        <div
          role="alert"
          style={{
            ...hudPanelStyle,
            top: 20,
            left: 'auto',
            right: 20,
            width: 320,
            borderColor: 'rgba(255, 197, 61, 0.85)',
            background: 'linear-gradient(160deg, rgba(42, 26, 4, 0.86), rgba(14, 10, 6, 0.8))',
            boxShadow: '0 0 28px rgba(255, 197, 61, 0.22), inset 0 0 18px rgba(255, 197, 61, 0.06)',
            color: '#ffe8b3'
          }}
        >
          <div style={{ fontSize: 12, color: '#ffc53d', letterSpacing: 2 }}>
            ⚠ APROVAÇÃO HUMANA REQUERIDA
          </div>
          <div style={{ height: 1, background: 'rgba(255, 197, 61, 0.45)', margin: '10px 0' }} />
          <div style={{ fontSize: 10, lineHeight: 1.7 }}>
            <div>
              <span style={{ color: 'rgba(255, 232, 179, 0.65)' }}>NÍVEL: </span>
              <strong style={{ color: isHighRisk ? '#ffc53d' : '#ffe8b3' }}>
                {riskLevel || 'NÃO INFORMADO'}
              </strong>
            </div>
            <div>
              <span style={{ color: 'rgba(255, 232, 179, 0.65)' }}>AGENTE: </span>
              {AGENT_LABELS[lastEvent.agentId] || lastEvent.agentId}
            </div>
            <div>
              <span style={{ color: 'rgba(255, 232, 179, 0.65)' }}>ESTÁGIO: </span>
              {lastEvent.workflowStage}
            </div>
            {lastEvent.currentActivity && (
              <div>
                <span style={{ color: 'rgba(255, 232, 179, 0.65)' }}>ATIVIDADE: </span>
                {lastEvent.currentActivity}
              </div>
            )}
            {lastEvent.metadata?.toolName && (
              <div>
                <span style={{ color: 'rgba(255, 232, 179, 0.65)' }}>FERRAMENTA: </span>
                {lastEvent.metadata.toolName}
              </div>
            )}
            {lastEvent.metadata?.targetFile && (
              <div>
                <span style={{ color: 'rgba(255, 232, 179, 0.65)' }}>ALVO: </span>
                {lastEvent.metadata.targetFile}
              </div>
            )}
          </div>
          <div style={{ fontSize: 9, marginTop: 10, color: 'rgba(255, 232, 179, 0.7)', lineHeight: 1.5 }}>
            GATE R3/R4: VALIDAÇÃO E APROVAÇÃO EXPLÍCITA DO RESPONSÁVEL ANTES DE PROSSEGUIR.
          </div>
        </div>
      )}
    </div>
  )
}
