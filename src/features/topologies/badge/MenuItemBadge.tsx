import React from 'react'
import type * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { useAngelContainer } from '@/features/angel/AngelContainerContext'
import type { AngelContainerStyle } from '@/features/angel/data/angelContainerMeta'
import { useDebugDistance, DistanceMetric, CoordFrame } from '@/context/DebugDistanceContext'
import { useBadgeAnimation } from '@/features/topologies/badge/useBadgeAnimation'
import { ProbeSphereBadge } from '@/features/topologies/badge/ProbeSphereBadge'
import { ImageBadge } from '@/features/topologies/badge/ImageBadge'
import { MarbleBadge } from '@/features/topologies/badge/MarbleBadge'
import { TextBadge } from '@/features/topologies/badge/TextBadge'

export interface MenuItemBadgeProps {
  label: string
  path: string
  kind?: 'text' | 'image' | 'marble'
  imageUrl?: string
  imageFrames?: string[]
  containerStyle?: AngelContainerStyle
  position?: [number, number, number] | THREE.Vector3
  scale?: number
  opacity?: number | React.MutableRefObject<number>
  normalizedDepth?: number // 0 (furthest back) to 1 (closest front)
  isHovered: boolean
  isExpanded: boolean
  isGlitching?: boolean
  isPaused?: boolean
  theme?: ThemeColor
  showDistance?: boolean
  distanceMetric?: DistanceMetric
  showCoordinates?: boolean
  coordFrame?: CoordFrame
  vertexTag?: string
  onSelect: (path: string) => void
  onHover: (hover: boolean) => void
}

interface StandardMenuBadgeProps extends MenuItemBadgeProps {
  effectiveContainer: AngelContainerStyle
  effectiveShowDistance: boolean
  effectiveMetric: DistanceMetric
  effectiveShowCoords: boolean
  effectiveCoordFrame: CoordFrame
}

const StandardMenuBadge: React.FC<StandardMenuBadgeProps> = ({
  label,
  path,
  kind,
  imageUrl,
  imageFrames,
  position,
  scale = 1,
  opacity = 1,
  normalizedDepth,
  isHovered,
  isExpanded,
  isGlitching = false,
  theme,
  vertexTag,
  onSelect,
  onHover,
  effectiveContainer,
  effectiveShowDistance,
  effectiveMetric,
  effectiveShowCoords,
  effectiveCoordFrame,
}) => {
  const primaryColorHex = theme?.primary ?? '#e2f872'
  const highlightColorHex = theme?.highlight ?? '#f5ff9e'

  const {
    itemGroupRef,
    textGroupRef,
    bgMeshRef,
    bgMaterialRef,
    floorMaterialRef,
    accentMaterialRef,
    glassMaterialRef,
    imgMeshRef,
    imgMaterialRef,
    imgShaderMaterialRef,
    swapUniforms,
    sphereMaterialRef,
    sphereWireMaterialRef,
    textRef,
    distTextRef,
    displayLabel,
    boxWidth,
    isImageBadge,
    hasSwapImageFrames,
    imageTextures,
    handleSync,
  } = useBadgeAnimation({
    label,
    kind,
    imageUrl,
    imageFrames,
    position,
    scale,
    opacity,
    normalizedDepth,
    isHovered,
    isGlitching,
    primaryColorHex,
    highlightColorHex,
    effectiveShowDistance,
    effectiveMetric,
    effectiveShowCoords,
    effectiveCoordFrame,
    vertexTag,
  })

  const handleBadgeClick = (e: { stopPropagation: () => void }) => {
    if (!isExpanded) return
    e.stopPropagation()
    onSelect(path)
  }

  const handleBadgePointerOver = (e: { stopPropagation: () => void }) => {
    if (!isExpanded) return
    e.stopPropagation()
    onHover(true)
  }

  const handleBadgePointerOut = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    onHover(false)
  }

  if (effectiveShowDistance) {
    return (
      <ProbeSphereBadge
        itemGroupRef={itemGroupRef}
        textGroupRef={textGroupRef}
        sphereMaterialRef={sphereMaterialRef}
        sphereWireMaterialRef={sphereWireMaterialRef}
        distTextRef={distTextRef}
        primaryColorHex={primaryColorHex}
        highlightColorHex={highlightColorHex}
        effectiveMetric={effectiveMetric}
        effectiveShowCoords={effectiveShowCoords}
        vertexTag={vertexTag}
        onClick={handleBadgeClick}
        onPointerOver={handleBadgePointerOver}
        onPointerOut={handleBadgePointerOut}
      />
    )
  }

  if (isImageBadge) {
    return (
      <ImageBadge
        itemGroupRef={itemGroupRef}
        textGroupRef={textGroupRef}
        bgMeshRef={bgMeshRef}
        bgMaterialRef={bgMaterialRef}
        floorMaterialRef={floorMaterialRef}
        accentMaterialRef={accentMaterialRef}
        glassMaterialRef={glassMaterialRef}
        imgMeshRef={imgMeshRef}
        imgMaterialRef={imgMaterialRef}
        label={label}
        effectiveContainer={effectiveContainer}
        primaryColorHex={primaryColorHex}
        highlightColorHex={highlightColorHex}
        initialTexture={imageTextures[0] ?? null}
        onClick={handleBadgeClick}
        onPointerOver={handleBadgePointerOver}
        onPointerOut={handleBadgePointerOut}
      />
    )
  }

  return (
    <TextBadge
      itemGroupRef={itemGroupRef}
      textGroupRef={textGroupRef}
      bgMeshRef={bgMeshRef}
      bgMaterialRef={bgMaterialRef}
      textRef={textRef}
      boxWidth={boxWidth}
      primaryColorHex={primaryColorHex}
      displayLabel={displayLabel}
      imgMeshRef={imgMeshRef}
      imgShaderMaterialRef={imgShaderMaterialRef}
      swapUniforms={swapUniforms}
      hasSwapImage={hasSwapImageFrames}
      swapTestId={hasSwapImageFrames ? `swap-image-${label}` : undefined}
      onSync={handleSync}
      onClick={handleBadgeClick}
      onPointerOver={handleBadgePointerOver}
      onPointerOut={handleBadgePointerOut}
    />
  )
}

export const MenuItemBadge: React.FC<MenuItemBadgeProps> = (props) => {
  const { containerStyle: globalContainerStyle } = useAngelContainer()
  const effectiveContainer: AngelContainerStyle =
    props.containerStyle ?? globalContainerStyle ?? 'capsule'
  const {
    showDistance: globalShowDistance,
    distanceMetric: globalMetric,
    showCoordinates: globalShowCoords,
    coordFrame: globalCoordFrame,
  } = useDebugDistance()

  const effectiveShowDistance = props.showDistance ?? globalShowDistance ?? false
  const effectiveMetric: DistanceMetric = props.distanceMetric ?? globalMetric ?? 'euclid'
  const effectiveShowCoords = props.showCoordinates ?? globalShowCoords ?? true
  const effectiveCoordFrame: CoordFrame = props.coordFrame ?? globalCoordFrame ?? 'view'

  if (props.kind === 'marble' && !effectiveShowDistance) {
    return (
      <MarbleBadge
        path={props.path}
        position={props.position}
        scale={props.scale}
        opacity={props.opacity}
        normalizedDepth={props.normalizedDepth}
        isHovered={props.isHovered}
        isExpanded={props.isExpanded}
        isGlitching={props.isGlitching}
        isPaused={props.isPaused}
        theme={props.theme}
        effectiveMetric={effectiveMetric}
        onSelect={props.onSelect}
        onHover={props.onHover}
      />
    )
  }

  return (
    <StandardMenuBadge
      {...props}
      effectiveContainer={effectiveContainer}
      effectiveShowDistance={effectiveShowDistance}
      effectiveMetric={effectiveMetric}
      effectiveShowCoords={effectiveShowCoords}
      effectiveCoordFrame={effectiveCoordFrame}
    />
  )
}
