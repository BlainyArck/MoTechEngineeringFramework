
import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { AgentSnapshot, AgentState } from './useTelemetry'

/** Paleta de estados no padrão Isométrico Cyber-Tech. */
export const STATE_COLORS: Record<AgentState, string> = {
  idle: '#8ea4bd',       // cinza-azulado claramente visível
  processing: '#00e5ff', // ciano otimizado
  waiting: '#ffc53d',    // amarelo pulsante
  error: '#ff4566',      // vermelho alerta
  success: '#3dff95'     // verde neon
}

export const AGENT_LABELS: Record<string, string> = {
  'mef-orchestrator': 'ORCHESTRATOR',
  'product-analyst': 'PRODUCT ANALYST',
  'software-architect': 'ARCHITECT',
  'engineering-planner': 'PLANNER',
  'developer': 'DEVELOPER',
  'qa-engineer': 'QA ENGINEER',
  'security-auditor': 'SECURITY',
  'technical-reviewer': 'REVIEWER'
}

const PARTICLE_COUNT = 8
const PARTICLE_RADIUS = 0.45

interface StationProps {
  position: [number, number, number]
  /** Rotação em Y para que a estação encare o centro da sala. */
  rotationY?: number
  snapshot: AgentSnapshot
  label?: string
}

const SCREEN_EMISSIVE_BASE: Record<AgentState, number> = {
  idle: 0.45,
  processing: 1.6,
  waiting: 1.1,
  error: 1.4,
  success: 1.2
}

const ROBOT_SHELL = '#c4d6e8'
const ROBOT_LIMB = '#9fb8d0'
/** Azul ciano brilhante emitido em toda a estação durante processing. */
const PROCESSING_GLOW = '#00f2ff'

/** Cadeira de escritório em [0, 0, 0.48], voltada para os monitores (-Z). */
const Chair: React.FC = () => (
  <group position={[0, 0, 0.48]}>
    {/* Base com rodízios */}
    <mesh position={[0, 0.03, 0]}>
      <cylinderGeometry args={[0.3, 0.3, 0.02, 6]} />
      <meshStandardMaterial color="#1a2636" metalness={0.4} roughness={0.5} />
    </mesh>
    {/* Coluna central */}
    <mesh position={[0, 0.2, 0]}>
      <cylinderGeometry args={[0.03, 0.03, 0.34, 10]} />
      <meshStandardMaterial color="#203040" metalness={0.5} roughness={0.4} />
    </mesh>
    {/* Assento */}
    <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.48, 0.08, 0.48]} />
      <meshStandardMaterial color="#1f3147" metalness={0.2} roughness={0.6} />
    </mesh>
    {/* Encosto inclinado para trás */}
    <mesh position={[0, 0.72, 0.22]} rotation={[0.15, 0, 0]} castShadow>
      <boxGeometry args={[0.44, 0.52, 0.06]} />
      <meshStandardMaterial color="#1f3147" metalness={0.2} roughness={0.6} />
    </mesh>
  </group>
)

/** Braço articulado do robô: ombro -> mão sobre o teclado, com digitação em processing. */
const RobotArm: React.FC<{
  side: -1 | 1
  color: string
  armRef: React.RefObject<THREE.Group>
}> = ({ side, color, armRef }) => {
  // Coordenadas locais ao grupo da cadeira (frente do robô = -Z)
  const shoulder = useMemo(() => new THREE.Vector3(side * 0.16, 0.67, -0.02), [side])
  const hand = useMemo(() => new THREE.Vector3(side * 0.14, 0.79, -0.36), [side])
  const { mid, quaternion, length } = useMemo(() => {
    const dir = new THREE.Vector3().subVectors(hand, shoulder)
    return {
      mid: new THREE.Vector3().addVectors(shoulder, hand).multiplyScalar(0.5).sub(shoulder),
      quaternion: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize()
      ),
      length: dir.length()
    }
  }, [shoulder, hand])
  const handLocal = useMemo(() => hand.clone().sub(shoulder), [hand, shoulder])

  return (
    <group ref={armRef} position={shoulder.toArray()}>
      {/* Articulação do ombro */}
      <mesh>
        <sphereGeometry args={[0.036, 10, 10]} />
        <meshStandardMaterial color={ROBOT_LIMB} metalness={0.2} roughness={0.65} />
      </mesh>
      {/* Braço inclinado para frente (-Z), em direção ao teclado */}
      <mesh position={mid.toArray()} quaternion={quaternion} castShadow>
        <cylinderGeometry args={[0.026, 0.03, length, 8]} />
        <meshStandardMaterial color={ROBOT_LIMB} metalness={0.2} roughness={0.65} />
      </mesh>
      {/* Mão pequena */}
      <mesh position={handLocal.toArray()}>
        <boxGeometry args={[0.055, 0.035, 0.065]} />
        <meshStandardMaterial
          color={ROBOT_SHELL}
          emissive={color}
          emissiveIntensity={0.35}
          metalness={0.2}
          roughness={0.6}
        />
      </mesh>
    </group>
  )
}

/** Robô estilizado sentado na cadeira, voltado para os monitores (-Z). */
const SeatedRobot: React.FC<{ color: string; isProcessing: boolean }> = ({
  color,
  isProcessing
}) => {
  const armLeftRef = useRef<THREE.Group>(null)
  const armRightRef = useRef<THREE.Group>(null)
  const visorMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const chestMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const statusLightRef = useRef<THREE.PointLight>(null)

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    const pulse = isProcessing ? Math.sin(t * 8) * 0.35 : 0
    const emissive = (isProcessing ? 2.3 : 1.1) + pulse

    if (visorMatRef.current) visorMatRef.current.emissiveIntensity = emissive
    if (chestMatRef.current) chestMatRef.current.emissiveIntensity = emissive * 0.8
    if (statusLightRef.current) {
      statusLightRef.current.intensity = (isProcessing ? 1.2 : 0.35) + pulse * 0.3
    }

    // Digitação leve e alternada (fases opostas) apenas durante processing
    const swing = isProcessing ? 0.05 : 0
    if (armLeftRef.current) armLeftRef.current.rotation.x = Math.sin(t * 11) * swing
    if (armRightRef.current) armRightRef.current.rotation.x = Math.sin(t * 11 + Math.PI) * swing
  })

  return (
    <group position={[0, 0, 0.48]}>
      {/* Tronco sobre o assento */}
      <mesh position={[0, 0.58, -0.01]} castShadow>
        <boxGeometry args={[0.24, 0.26, 0.18]} />
        <meshStandardMaterial color={ROBOT_SHELL} metalness={0.2} roughness={0.65} />
      </mesh>
      {/* Faixa/peito emissivo na cor do estado (frente = -Z) */}
      <mesh position={[0, 0.58, -0.105]}>
        <boxGeometry args={[0.14, 0.05, 0.012]} />
        <meshStandardMaterial
          ref={chestMatRef}
          color={color}
          emissive={color}
          emissiveIntensity={1.1}
          toneMapped={false}
        />
      </mesh>

      {/* Cabeça estilizada */}
      <mesh position={[0, 0.82, -0.02]} castShadow>
        <boxGeometry args={[0.2, 0.18, 0.18]} />
        <meshStandardMaterial color={ROBOT_SHELL} metalness={0.2} roughness={0.6} />
      </mesh>
      {/* Visor frontal voltado para -Z */}
      <mesh position={[0, 0.82, -0.13]}>
        <boxGeometry args={[0.15, 0.065, 0.02]} />
        <meshStandardMaterial
          ref={visorMatRef}
          color={color}
          emissive={color}
          emissiveIntensity={1.1}
          toneMapped={false}
        />
      </mesh>
      {/* Antenas + orelhas laterais */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.06, 0.955, -0.02]}>
            <cylinderGeometry args={[0.008, 0.01, 0.07, 6]} />
            <meshStandardMaterial color={ROBOT_LIMB} metalness={0.2} roughness={0.65} />
          </mesh>
          <mesh position={[side * 0.06, 0.995, -0.02]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={isProcessing ? 2 : 1}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[side * 0.115, 0.82, -0.02]}>
            <boxGeometry args={[0.03, 0.07, 0.07]} />
            <meshStandardMaterial color={ROBOT_LIMB} metalness={0.2} roughness={0.65} />
          </mesh>
        </group>
      ))}

      {/* Braços com mãos sobre o teclado */}
      <RobotArm side={-1} color={color} armRef={armLeftRef} />
      <RobotArm side={1} color={color} armRef={armRightRef} />

      {/* Pernas sentadas: coxas para -Z, canelas descendo até o piso */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.09, 0.44, -0.10]} castShadow>
            <boxGeometry args={[0.075, 0.075, 0.22]} />
            <meshStandardMaterial color={ROBOT_LIMB} metalness={0.2} roughness={0.65} />
          </mesh>
          <mesh position={[side * 0.09, 0.30, -0.19]} castShadow>
            <boxGeometry args={[0.07, 0.26, 0.07]} />
            <meshStandardMaterial color={ROBOT_LIMB} metalness={0.2} roughness={0.65} />
          </mesh>
          <mesh position={[side * 0.09, 0.15, -0.22]}>
            <boxGeometry args={[0.08, 0.04, 0.12]} />
            <meshStandardMaterial color={ROBOT_SHELL} metalness={0.2} roughness={0.65} />
          </mesh>
        </group>
      ))}

      {/* Luz de status do robô: mais forte quando processing */}
      <pointLight
        ref={statusLightRef}
        position={[0, 0.82, -0.17]}
        color={color}
        intensity={isProcessing ? 1.2 : 0.35}
        distance={1.6}
      />
    </group>
  )
}

export const Station: React.FC<StationProps> = ({
  position,
  rotationY = 0,
  snapshot,
  label
}) => {
  const color = useMemo(
    () => STATE_COLORS[snapshot.state] || STATE_COLORS.idle,
    [snapshot.state]
  )
  const isProcessing = snapshot.state === 'processing'
  const isWaiting = snapshot.state === 'waiting'
  const isError = snapshot.state === 'error'
  /** Em processing, toda a estação emite azul ciano (#00f2ff). */
  const glowColor = isProcessing ? PROCESSING_GLOW : color

  const screenMatLeft = useRef<THREE.MeshStandardMaterial>(null)
  const screenMatRight = useRef<THREE.MeshStandardMaterial>(null)
  const accentMat = useRef<THREE.MeshStandardMaterial>(null)
  const deskTrimMat = useRef<THREE.MeshStandardMaterial>(null)
  const particlesRef = useRef<THREE.Group>(null)
  const pulseRingRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    let intensity = SCREEN_EMISSIVE_BASE[snapshot.state] ?? SCREEN_EMISSIVE_BASE.idle

    if (isProcessing) {
      intensity += Math.sin(t * 8) * 0.2
    } else if (isWaiting) {
      intensity += Math.sin(t * 4) * 0.3
    } else if (isError) {
      intensity = 1.1 + Math.abs(Math.sin(t * 6)) * 0.5
    } else if (snapshot.state === 'success') {
      intensity += Math.sin(t * 2) * 0.15
    }

    if (screenMatLeft.current) screenMatLeft.current.emissiveIntensity = intensity
    if (screenMatRight.current) screenMatRight.current.emissiveIntensity = intensity
    if (accentMat.current) {
      accentMat.current.emissiveIntensity = isProcessing ? 2.2 + Math.sin(t * 8) * 0.5 : intensity * 0.6
    }
    if (deskTrimMat.current) {
      deskTrimMat.current.emissiveIntensity = isProcessing ? 2.4 + Math.sin(t * 8) * 0.5 : 0.8
    }

    if (isProcessing && particlesRef.current) {
      particlesRef.current.rotation.y = t * 1.4
      particlesRef.current.position.y = 1.28 + Math.sin(t * 3) * 0.08
    }

    if ((isProcessing || isWaiting || isError) && pulseRingRef.current) {
      const pulse = 1 + Math.sin(t * (isError ? 8 : 4)) * 0.12
      pulseRingRef.current.scale.set(pulse, pulse, 1)
    }
  })

  const particles = useMemo(
    () =>
      Array.from({ length: PARTICLE_COUNT }, (_, i) => {
        const angle = (i / PARTICLE_COUNT) * Math.PI * 2
        return [
          Math.cos(angle) * PARTICLE_RADIUS,
          Math.sin(i * 1.7) * 0.18,
          Math.sin(angle) * PARTICLE_RADIUS
        ] as [number, number, number]
      }),
    []
  )

  const displayName = label || AGENT_LABELS[snapshot.agentId] || snapshot.agentId
  const shortTask = snapshot.currentTask
    ? snapshot.currentTask.length > 34
      ? `${snapshot.currentTask.slice(0, 33)}…`
      : snapshot.currentTask
    : undefined

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[0.95, 1.02, 0.04, 8]} />
        <meshStandardMaterial color="#25384e" metalness={0.25} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.84, 0.9, 8]} />
        <meshStandardMaterial
          ref={accentMat}
          color={glowColor}
          emissive={glowColor}
          emissiveIntensity={isProcessing ? 2.2 : 0.3}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, 0.72, -0.08]} castShadow receiveShadow>
        <boxGeometry args={[1.15, 0.07, 0.62]} />
        <meshStandardMaterial color="#314861" metalness={0.3} roughness={0.55} />
      </mesh>
      {[-0.52, 0.52].map((x) => (
        <mesh key={x} position={[x, 0.36, -0.08]} castShadow>
          <boxGeometry args={[0.06, 0.7, 0.56]} />
          <meshStandardMaterial color="#24374d" metalness={0.25} roughness={0.6} />
        </mesh>
      ))}
      {/* Contorno luminoso da borda frontal da mesa */}
      <mesh position={[0, 0.68, 0.235]}>
        <boxGeometry args={[1.0, 0.018, 0.015]} />
        <meshStandardMaterial
          ref={deskTrimMat}
          color={glowColor}
          emissive={glowColor}
          emissiveIntensity={isProcessing ? 2.4 : 0.8}
          toneMapped={false}
        />
      </mesh>
      {/* Teclado sobre a mesa, sob as mãos do robô */}
      <mesh position={[0, 0.762, 0.10]}>
        <boxGeometry args={[0.42, 0.014, 0.13]} />
        <meshStandardMaterial color="#1b2a3c" metalness={0.25} roughness={0.6} />
      </mesh>

      {[-0.25, 0.25].map((x, idx) => (
        <group key={x} position={[x, 1.0, -0.22]} rotation={[0, idx === 0 ? 0.14 : -0.14, 0]}>
          <mesh position={[0, -0.17, 0.02]}>
            <cylinderGeometry args={[0.02, 0.03, 0.22, 8]} />
            <meshStandardMaterial color="#203246" metalness={0.25} roughness={0.6} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.44, 0.31, 0.035]} />
            <meshStandardMaterial color="#1c2a3c" metalness={0.25} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.021]}>
            <planeGeometry args={[0.39, 0.26]} />
            <meshStandardMaterial
              ref={idx === 0 ? screenMatLeft : screenMatRight}
              color={glowColor}
              emissive={glowColor}
              emissiveIntensity={SCREEN_EMISSIVE_BASE[snapshot.state] ?? 0.35}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      <Chair />
      <SeatedRobot color={glowColor} isProcessing={isProcessing} />

      {(isProcessing || isWaiting || isError) && (
        <mesh
          ref={pulseRingRef}
          position={[0, 0.9, -0.22]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.42, 0.46, 24]} />
          <meshStandardMaterial
            color={glowColor}
            emissive={glowColor}
            emissiveIntensity={2}
            toneMapped={false}
            side={THREE.DoubleSide}
            transparent
            opacity={0.75}
          />
        </mesh>
      )}

      {isProcessing && (
        <group ref={particlesRef} position={[0, 1.28, -0.08]}>
          {particles.map((pos, i) => (
            <mesh key={i} position={pos}>
              <octahedronGeometry args={[0.035, 0]} />
              <meshStandardMaterial
                color={glowColor}
                emissive={glowColor}
                emissiveIntensity={3}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      )}

      <Text
        position={[0, 0.06, 0.82]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.2}
        color="#e6f4ff"
        outlineWidth={0.015}
        outlineColor="#0d1828"
        anchorX="center"
        anchorY="middle"
      >
        {displayName}
      </Text>

      {shortTask && (
        <Text
          position={[0, 1.52, -0.1]}
          fontSize={0.14}
          color={color}
          outlineWidth={0.01}
          outlineColor="#0d1828"
          anchorX="center"
          anchorY="middle"
          maxWidth={1.6}
          textAlign="center"
        >
          {shortTask}
        </Text>
      )}
    </group>
  )
}

export default Station
