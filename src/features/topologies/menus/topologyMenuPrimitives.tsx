import React, { useRef, useState } from 'react'
import type * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { MenuItemBadge } from '@/features/topologies/badge/MenuItemBadge'
import type { MenuItemConfig } from '@/features/topologies/config/menuItems'

export interface TopologyMenuProps<P> {
  isExpanded: boolean
  onSelect: (path: string) => void
  isGlitching?: boolean
  isPaused?: boolean
  theme?: ThemeColor
  params: P
}

/**
 * Shared ref and hover-state bundle for every 3D topology menu.
 */
export function useTopologyMenuState() {
  const rootGroupRef = useRef<THREE.Group>(null)
  const itemGroupRefs = useRef<(THREE.Group | null)[]>([])
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const currentScale = useRef(0)
  const currentOpacity = useRef(0)

  return {
    rootGroupRef,
    itemGroupRefs,
    hoveredIdx,
    setHoveredIdx,
    currentScale,
    currentOpacity,
  }
}

interface TopologyBadgeSlotProps {
  item: MenuItemConfig
  index: number
  itemGroupRefs: React.MutableRefObject<(THREE.Group | null)[]>
  currentOpacity: React.MutableRefObject<number>
  hoveredIdx: number | null
  setHoveredIdx: React.Dispatch<React.SetStateAction<number | null>>
  isExpanded: boolean
  isGlitching: boolean
  isPaused: boolean
  theme?: ThemeColor
  onSelect: (path: string) => void
  vertexTag?: string
  onHoverChange?: (hover: boolean) => void
}

/**
 * Standardized orbiting/projected slot wrapper binding a ref-tracked `<group>` to `MenuItemBadge`.
 */
export const TopologyBadgeSlot: React.FC<TopologyBadgeSlotProps> = ({
  item,
  index,
  itemGroupRefs,
  currentOpacity,
  hoveredIdx,
  setHoveredIdx,
  isExpanded,
  isGlitching,
  isPaused,
  theme,
  onSelect,
  vertexTag,
  onHoverChange,
}) => (
  <group
    ref={(el) => {
      itemGroupRefs.current[index] = el
    }}
  >
    <MenuItemBadge
      label={item.label}
      path={item.path}
      kind={item.kind}
      imageUrl={item.imageUrl}
      imageFrames={item.imageFrames}
      containerStyle={item.containerStyle}
      opacity={currentOpacity}
      vertexTag={vertexTag}
      isHovered={hoveredIdx === index}
      isExpanded={isExpanded}
      isGlitching={isGlitching}
      isPaused={isPaused}
      theme={theme}
      onSelect={onSelect}
      onHover={(hover) => {
        setHoveredIdx(hover ? index : null)
        onHoverChange?.(hover)
      }}
    />
  </group>
)
