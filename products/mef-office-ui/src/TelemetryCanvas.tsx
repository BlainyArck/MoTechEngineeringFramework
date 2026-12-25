import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Grid, Lightformer, OrbitControls, Text } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'
import { useTelemetry, AGENT_IDS } from './useTelemetry'
import { Station, STATE_COLORS, AGENT_LABELS } from './Station'

/** Layout em U (war room): 7 estações especializadas ao redor da mesa de comando central. */
const SPECIALIST_POSITIONS: Array<[number, number, number]> = [
  [-4.4, 0, -2.8],
  [-4.4, 0, 0],
  [-4.4, 0, 2.8],
  [0, 0, -4.6],
  [4.4, 0, -2.8],
  [4.4, 0, 0],
  [4.4, 0, 2.8]
]

const ORCHESTRATOR_ID = 'mef-orchestrator'
const PILLAR_COUNT = 6
const PILLAR_RADIUS = 1.55

/** Mesa de comando central do Orquestrador com anéis holográficos e pilares de luz. */
const CommandTower: React.FC<{ color: string; activity: boolean }> = ({ color, activity }) => {
  const ringsRef = useRef<THREE.Group>(null)
  const coreRef = useRef<THREE.Mesh>(null)

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime()
    if (ringsRef.current) {
      ringsRef.current.rotation.y += delta * 0.35
      ringsRef.current.rotation.z = Math.sin(t * 0.7) * 0.06
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.8
      coreRef.current.position.y = 1.55 + Math.sin(t * 2) * 0.08
    }
  })

  return (
    <group position={[0, 0, 0]}>
      {/* Plataforma octogonal elevada */}
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.05, 2.25, 0.2, 8]} />
        <meshStandardMaterial color="#22354b" metalness={0.3} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.85, 1.96, 8]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.1}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Mesa de comando central */}
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.12, 1.28, 0.12, 8]} />
        <meshStandardMaterial color="#314861" metalness={0.3} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.85, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 1.06, 8]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.6}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Console inclinado */}
      {[0, 1, 2, 3].map((i) => {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4
        return (
          <mesh
            key={i}
            position={[Math.sin(angle) * 0.62, 0.95, Math.cos(angle) * 0.62]}
            rotation={[-0.45, angle, 0]}
          >
            <planeGeometry args={[0.55, 0.24]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={activity ? 1.6 : 0.8}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        )
      })}

      {/* Pilares verticais brilhantes */}
      {Array.from({ length: PILLAR_COUNT }, (_, i) => {
        const angle = (i / PILLAR_COUNT) * Math.PI * 2
        return (
          <mesh
            key={i}
            position={[
              Math.cos(angle) * PILLAR_RADIUS,
              1.25,
              Math.sin(angle) * PILLAR_RADIUS
            ]}
          >
            <cylinderGeometry args={[0.035, 0.045, 2.1, 8]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={activity ? 2.0 : 1.0}
              toneMapped={false}
              transparent
              opacity={0.85}
            />
          </mesh>
        )
      })}

      {/* Anéis holográficos rotativos */}
      <group ref={ringsRef} position={[0, 1.5, 0]}>
        {[0, 0.42, 0.86].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2 + i * 0.14, 0, 0]}>
            <torusGeometry args={[1.05 - i * 0.18, 0.018, 8, 48]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={1.6 - i * 0.25}
              toneMapped={false}
              transparent
              opacity={0.9}
            />
          </mesh>
        ))}
      </group>

      {/* Coluna holográfica + núcleo */}
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 1.9, 24, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={activity ? 0.14 : 0.07}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={coreRef} position={[0, 1.55, 0]}>
        <icosahedronGeometry args={[0.32, 1]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={activity ? 1.9 : 1.1}
          wireframe
          toneMapped={false}
        />
      </mesh>

      {/* Luz do holograma */}
      <pointLight position={[0, 2, 0]} color={color} intensity={activity ? 2.2 : 1.2} distance={9} />

      {/* Rótulo */}
      <Text
        position={[0, 3.0, 0]}
        fontSize={0.3}
        color="#e6f4ff"
        outlineWidth={0.02}
        outlineColor="#0d1828"
        anchorX="center"
        anchorY="middle"
      >
        {AGENT_LABELS[ORCHESTRATOR_ID]}
      </Text>
    </group>
  )
}

const Scene = () => {
  const { snapshot } = useTelemetry()

  const stations = useMemo(() => {
    const specialistIds = AGENT_IDS.filter((id) => id !== ORCHESTRATOR_ID)
    return specialistIds.map((agentId, index) => {
      const pos = SPECIALIST_POSITIONS[index]
      return {
        agentId,
        pos,
        // Orienta a estação para o centro da sala de comando
        rotationY: Math.atan2(-pos[0], -pos[2])
      }
    })
  }, [])

  const orchestrator = snapshot.agents[ORCHESTRATOR_ID] || {
    agentId: ORCHESTRATOR_ID,
    state: 'idle' as const,
    workflowStage: snapshot.globalStage
  }
  const orchestratorColor = STATE_COLORS[orchestrator.state] || STATE_COLORS.idle

  return (
    <>
      <color attach="background" args={['#0d1828']} />
      <fog attach="fog" args={['#0d1828', 28, 60]} />

      {/* Iluminação fria de sala de controle */}
      <ambientLight intensity={0.85} color="#ffffff" />
      <hemisphereLight args={['#c9e6ff', '#243650', 0.9]} />
      <directionalLight
        position={[9, 14, 7]}
        intensity={1.7}
        color="#ffffff"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />
      <directionalLight position={[-8, 6, -6]} intensity={0.55} color="#ffffff" />

      {/* Piso escuro metálico + grid cyber-tech */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#1b2a3d" metalness={0.35} roughness={0.55} />
      </mesh>
      <Grid
        position={[0, 0.002, 0]}
        args={[24, 24]}
        cellSize={0.8}
        cellThickness={0.5}
        cellColor="#385c7a"
        sectionSize={4}
        sectionThickness={1}
        sectionColor="#4ec3de"
        fadeDistance={26}
        fadeStrength={1.4}
        infiniteGrid
      />

      {/* Faixas de piso delineando a área de comando */}
      {[-5.6, 5.6].map((x) => (
        <mesh key={x} position={[x, 0.012, 0]}>
          <boxGeometry args={[0.025, 0.008, 11]} />
          <meshStandardMaterial
            color="#4ec3de"
            emissive="#4ec3de"
            emissiveIntensity={0.6}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Torre Central / Orquestrador */}
      <CommandTower
        color={orchestratorColor}
        activity={orchestrator.state === 'processing'}
      />

      {/* 7 Estações Especializadas */}
      {stations.map(({ agentId, pos, rotationY }) => (
        <Station
          key={agentId}
          position={pos}
          rotationY={rotationY}
          snapshot={snapshot.agents[agentId] || {
            agentId,
            state: 'idle',
            workflowStage: snapshot.globalStage
          }}
        />
      ))}

      {/* Bloom para telas emissivas, hologramas e estações ativas */}
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1.05}
          luminanceSmoothing={0.2}
          intensity={0.45}
          radius={0.35}
        />
      </EffectComposer>

      <Environment resolution={256}>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <Lightformer intensity={3} color="#ffffff" form="rect" scale={[10, 10, 1]} position={[0, 0, 10]} />
        </group>
      </Environment>

      <OrbitControls
        makeDefault
        enableDamping
        enablePan={false}
        maxPolarAngle={Math.PI / 2.15}
        minDistance={8}
        maxDistance={26}
        target={[0, 0.7, 0]}
      />
    </>
  )
}

export default Scene
