'use client'

import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Spinning wireframe sphere with orbiting particles
function Globe({ confidence }: { confidence: number }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const particlesRef = useRef<THREE.Points>(null)
  const ringRef = useRef<THREE.Mesh>(null)

  // Generate sphere points on a geodesic grid
  const particlePositions = useMemo(() => {
    const count = 80
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(-1 + (2 * i) / count)
      const theta = Math.sqrt(count * Math.PI) * phi
      const r = 1.35 + Math.random() * 0.25
      positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = r * Math.cos(phi)
    }
    return positions
  }, [])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (meshRef.current) {
      meshRef.current.rotation.y = t * 0.18
      meshRef.current.rotation.x = Math.sin(t * 0.12) * 0.15
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y = -t * 0.10
      particlesRef.current.rotation.z = t * 0.06
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.35
      ringRef.current.rotation.x = 0.6 + Math.sin(t * 0.2) * 0.05
    }
  })

  const wireColor = new THREE.Color('#adc6ff')
  const particleColor = new THREE.Color('#4d8eff')

  return (
    <>
      {/* Ambient + point light */}
      <ambientLight intensity={0.3} />
      <pointLight position={[3, 3, 3]} intensity={1.2} color="#adc6ff" />
      <pointLight position={[-2, -2, -2]} intensity={0.5} color="#ffb95f" />

      {/* Main wireframe sphere */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[1, 18, 14]} />
        <meshBasicMaterial
          color={wireColor}
          wireframe
          transparent
          opacity={0.18}
        />
      </mesh>

      {/* Inner solid sphere with emissive glow */}
      <mesh>
        <sphereGeometry args={[0.78, 32, 32]} />
        <meshStandardMaterial
          color="#0c1628"
          emissive="#0a1830"
          emissiveIntensity={0.8}
          transparent
          opacity={0.85}
          roughness={0.2}
          metalness={0.6}
        />
      </mesh>

      {/* Orbiting ring */}
      <mesh ref={ringRef} rotation={[0.6, 0, 0]}>
        <torusGeometry args={[1.15, 0.012, 8, 80]} />
        <meshBasicMaterial color="#adc6ff" transparent opacity={0.45} />
      </mesh>

      {/* Second thinner ring at different angle */}
      <mesh rotation={[1.2, 0.5, 0]}>
        <torusGeometry args={[1.28, 0.006, 8, 80]} />
        <meshBasicMaterial color="#ffb95f" transparent opacity={0.2} />
      </mesh>

      {/* Particle cloud */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color={particleColor}
          size={0.028}
          transparent
          opacity={0.8}
          sizeAttenuation
        />
      </points>

      {/* Confidence-driven arc — outer glow ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.004, 8, 120, (confidence / 100) * Math.PI * 2]} />
        <meshBasicMaterial color="#adc6ff" transparent opacity={0.7} />
      </mesh>
    </>
  )
}

interface NeuralGlobeProps {
  confidence: number
  size?: number
}

export function NeuralGlobe({ confidence, size = 96 }: NeuralGlobeProps) {
  return (
    <div style={{ width: size, height: size }} className="shrink-0">
      <Canvas
        camera={{ position: [0, 0, 3.2], fov: 38 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: 'transparent' }}
      >
        <Globe confidence={confidence} />
      </Canvas>
    </div>
  )
}
