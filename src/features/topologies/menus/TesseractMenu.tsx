import React, { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { TESSERACT_ITEMS } from '@/features/topologies/config/topologySlots'
import type { TesseractParams } from '@/features/topologies/config/geometryConfig'
import { updateExpandCollapse } from '@/features/topologies/math/topologyHelpers'
import {
  TESSERACT_4D_VERTICES,
  TESSERACT_EDGES,
  formatTesseractVertexTag,
  packTesseractLineBuffer,
  packTesseractPointsBuffer,
  project4D,
} from '@/features/topologies/math/tesseractMath'
import {
  TopologyBadgeSlot,
  TopologyMenuProps,
  useTopologyMenuState,
} from '@/features/topologies/menus/topologyMenuPrimitives'

export type TesseractMenuProps = TopologyMenuProps<TesseractParams>

const TesseractWireframe: React.FC<{
  showWires: boolean
  wireStyle: TesseractParams['wireStyle']
  primaryColorHex: string
  linePositions: Float32Array
  pointsPositions: Float32Array
  linesRef: React.RefObject<THREE.LineSegments | null>
  lineGeomRef: React.RefObject<THREE.BufferGeometry | null>
  lineDashedMatRef: React.RefObject<THREE.LineDashedMaterial | null>
  lineBasicMatRef: React.RefObject<THREE.LineBasicMaterial | null>
  pointsGeomRef: React.RefObject<THREE.BufferGeometry | null>
  pointsMatRef: React.RefObject<THREE.PointsMaterial | null>
}> = ({
  showWires,
  wireStyle,
  primaryColorHex,
  linePositions,
  pointsPositions,
  linesRef,
  lineGeomRef,
  lineDashedMatRef,
  lineBasicMatRef,
  pointsGeomRef,
  pointsMatRef,
}) => {
  // WebGL GPU memory cleanup (captures mounted buffers/materials so style toggles dispose old branch)
  useEffect(() => {
    const lineGeom = lineGeomRef.current
    const lineDashedMat = lineDashedMatRef.current
    const lineBasicMat = lineBasicMatRef.current
    const pointsGeom = pointsGeomRef.current
    const pointsMat = pointsMatRef.current
    return () => {
      lineGeom?.dispose()
      lineDashedMat?.dispose()
      lineBasicMat?.dispose()
      pointsGeom?.dispose()
      pointsMat?.dispose()
    }
  }, [showWires, wireStyle, lineGeomRef, lineDashedMatRef, lineBasicMatRef, pointsGeomRef, pointsMatRef])

  if (!showWires) return null

  if (wireStyle === 'points') {
    return (
      <points>
        <bufferGeometry ref={pointsGeomRef}>
          <bufferAttribute attach="attributes-position" args={[pointsPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={pointsMatRef}
          color={primaryColorHex}
          size={0.06}
          sizeAttenuation={true}
          transparent={true}
          opacity={0}
        />
      </points>
    )
  }

  return (
    <lineSegments ref={linesRef}>
      <bufferGeometry ref={lineGeomRef}>
        <bufferAttribute attach="attributes-position" args={[linePositions, 3]} />
      </bufferGeometry>
      {wireStyle === 'dashed' ? (
        <lineDashedMaterial
          ref={lineDashedMatRef}
          color={primaryColorHex}
          dashSize={0.08}
          gapSize={0.05}
          transparent={true}
          opacity={0}
        />
      ) : (
        <lineBasicMaterial
          ref={lineBasicMatRef}
          color={primaryColorHex}
          transparent={true}
          opacity={0}
        />
      )}
    </lineSegments>
  )
}

export const TesseractMenu: React.FC<TesseractMenuProps> = ({
  isExpanded,
  onSelect,
  isGlitching = false,
  isPaused = false,
  theme,
  params,
}) => {
  const {
    rootGroupRef: groupRef,
    itemGroupRefs,
    hoveredIdx,
    setHoveredIdx,
    currentScale,
    currentOpacity,
  } = useTopologyMenuState()
  const linesRef = useRef<THREE.LineSegments>(null)
  const lineGeomRef = useRef<THREE.BufferGeometry>(null)
  const lineDashedMatRef = useRef<THREE.LineDashedMaterial>(null)
  const lineBasicMatRef = useRef<THREE.LineBasicMaterial>(null)
  const pointsGeomRef = useRef<THREE.BufferGeometry>(null)
  const pointsMatRef = useRef<THREE.PointsMaterial>(null)

  const angleXW = useRef(0)
  const angleYZ = useRef(0)

  const linePositions = useMemo(() => new Float32Array(TESSERACT_EDGES.length * 6), [])
  const pointsPositions = useMemo(() => new Float32Array(16 * 3), [])
  const primaryColorHex = theme?.primary ?? '#e2f872'

  const projectedVertices = useRef<THREE.Vector3[]>(
    TESSERACT_4D_VERTICES.map(() => new THREE.Vector3())
  )

  useFrame((_, delta) => {
    if (!groupRef.current) return
    if (updateExpandCollapse(groupRef.current, currentScale, currentOpacity, isExpanded, delta)) {
      return
    }

    // Advance 4D rotation angles
    if (!isPaused) {
      const speed = hoveredIdx !== null ? params.speed4D * 0.25 : params.speed4D
      const glitchJitter = isGlitching ? THREE.MathUtils.randFloatSpread(0.04) : 0
      angleXW.current += speed * delta + glitchJitter
      angleYZ.current += speed * 0.7 * delta + glitchJitter * 0.5
    }

    // Project all 16 vertices to 3D in-place with zero allocations
    for (let i = 0; i < 16; i++) {
      project4D(
        TESSERACT_4D_VERTICES[i],
        angleXW.current,
        angleYZ.current,
        params.distance,
        params.cubeSize,
        projectedVertices.current[i]
      )
    }

    // Update 3D wireframe / points coordinates
    if (params.showWires) {
      if (params.wireStyle === 'points') {
        if (pointsGeomRef.current) {
          packTesseractPointsBuffer(projectedVertices.current, pointsPositions)
          pointsGeomRef.current.attributes.position.needsUpdate = true
        }
        if (pointsMatRef.current) {
          pointsMatRef.current.opacity = currentOpacity.current * 0.85
          pointsMatRef.current.color.set(primaryColorHex)
        }
      } else {
        if (lineGeomRef.current) {
          packTesseractLineBuffer(projectedVertices.current, linePositions)
          lineGeomRef.current.attributes.position.needsUpdate = true
          if (params.wireStyle === 'dashed' && linesRef.current) {
            linesRef.current.computeLineDistances()
          }
        }

        const activeLineMat = params.wireStyle === 'dashed' ? lineDashedMatRef.current : lineBasicMatRef.current
        if (activeLineMat) {
          activeLineMat.opacity = currentOpacity.current * (params.wireStyle === 'dashed' ? 0.45 : 0.35)
          activeLineMat.color.set(primaryColorHex)
        }
      }
    }

    // Update badge positions to match projected 4D vertices
    TESSERACT_ITEMS.forEach((item, index) => {
      const p = projectedVertices.current[item.vertexIdx]
      const itemGroup = itemGroupRefs.current[index]
      if (itemGroup && p) {
        itemGroup.position.copy(p)
      }
    })
  })

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      <TesseractWireframe
        showWires={params.showWires}
        wireStyle={params.wireStyle}
        primaryColorHex={primaryColorHex}
        linePositions={linePositions}
        pointsPositions={pointsPositions}
        linesRef={linesRef}
        lineGeomRef={lineGeomRef}
        lineDashedMatRef={lineDashedMatRef}
        lineBasicMatRef={lineBasicMatRef}
        pointsGeomRef={pointsGeomRef}
        pointsMatRef={pointsMatRef}
      />

      {TESSERACT_ITEMS.map((item, index) => (
        <TopologyBadgeSlot
          key={item.label}
          item={item}
          index={index}
          itemGroupRefs={itemGroupRefs}
          currentOpacity={currentOpacity}
          hoveredIdx={hoveredIdx}
          setHoveredIdx={setHoveredIdx}
          isExpanded={isExpanded}
          isGlitching={isGlitching}
          isPaused={isPaused}
          theme={theme}
          onSelect={onSelect}
          vertexTag={formatTesseractVertexTag(item.vertexIdx)}
        />
      ))}
    </group>
  )
}
