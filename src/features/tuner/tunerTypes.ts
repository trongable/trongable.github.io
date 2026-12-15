import type { GeometryMode, AllGeometryParams } from '@/features/topologies/config/geometryConfig'
import type { ThemeId } from '@/context/ThemeContext'
import type { AngelContainerStyle } from '@/features/angel/angelContainerMeta'
import type { DistanceMetric, CoordFrame, CameraElevation } from '@/context/DebugDistanceContext'
import type { CameraAngles } from '@/features/scene/cameraMath'
import type { PowerMode } from '@/hooks/usePowerManager'
import type { GalleryChamberParams } from '@/features/gallery/data/galleryTunerConfig'
import type { AboutBioParams } from '@/features/about/data/aboutTunerConfig'
import type { MarblesSceneParams } from '@/features/marbles/data/marblesTunerConfig'

export type TunerTabId = 'geo' | 'vfx'

export interface TunerTopologyProps {
  activeMode?: GeometryMode
  onModeChange?: (mode: GeometryMode) => void
  params?: AllGeometryParams
  onParamChange?: <M extends GeometryMode, K extends keyof AllGeometryParams[M]>(
    mode: M,
    key: K,
    val: AllGeometryParams[M][K]
  ) => void
  onResetParams?: (mode: GeometryMode) => void
  onClose?: () => void
}

export interface TunerVfxProps {
  currentThemeId?: ThemeId
  currentThemePrimary?: string
  currentThemeHighlight?: string
  onThemeChange?: (id: ThemeId) => void
  onCustomColorChange?: (primaryHex: string) => void
  isThemeLocked?: boolean
  onToggleThemeLock?: (locked: boolean) => void
  glitchInterval?: number
  onGlitchIntervalChange?: (seconds: number) => void
  imageRate?: number
  onImageRateChange?: (rate: number) => void
  onTriggerGlitch?: () => void
}

export interface TunerPowerProps {
  powerMode?: PowerMode
  onPowerModeChange?: (mode: PowerMode) => void
  targetFps?: number | null
  targetDpr?: number | [number, number]
}

export interface TunerAngelProps {
  angelContainer?: AngelContainerStyle
  onAngelContainerChange?: (style: AngelContainerStyle) => void
}

export interface TunerDebugTelemetryProps {
  showDistance?: boolean
  onToggleShowDistance?: (show: boolean) => void
  distanceMetric?: DistanceMetric
  onDistanceMetricChange?: (metric: DistanceMetric) => void
  showCoordinates?: boolean
  onToggleShowCoordinates?: (show: boolean) => void
  coordFrame?: CoordFrame
  onCoordFrameChange?: (frame: CoordFrame) => void
  cameraElevation?: CameraElevation
  onCameraElevationChange?: (elevation: CameraElevation) => void
}

export interface TunerOrbitProps {
  cameraAngles?: CameraAngles
  onCameraAnglesChange?: (angles: CameraAngles) => void
  onResetCameraAngles?: () => void
}

export interface TunerPauseProps {
  isPaused?: boolean
  onTogglePause?: (paused?: boolean) => void
}

export interface TunerGalleryDomainProps {
  isGalleryPage?: boolean
  videoParams?: GalleryChamberParams
  onVideoParamChange?: <K extends keyof GalleryChamberParams>(
    key: K,
    val: GalleryChamberParams[K]
  ) => void
  onResetVideoParams?: () => void
}

export interface TunerAboutDomainProps {
  isAboutPage?: boolean
  aboutParams?: AboutBioParams
  onAboutParamChange?: <K extends keyof AboutBioParams>(
    key: K,
    val: AboutBioParams[K]
  ) => void
  onResetAboutParams?: () => void
}

export interface TunerMarblesDomainProps {
  isMarblesPage?: boolean
  marblesParams?: MarblesSceneParams
  onMarblesParamChange?: <K extends keyof MarblesSceneParams>(
    key: K,
    val: MarblesSceneParams[K]
  ) => void
  onResetMarblesParams?: () => void
  onRedropMarbles?: () => void
  isSkateparkActive?: boolean
  isArenaZoomed?: boolean
  onToggleSkatepark?: (active: boolean) => void
  onToggleArenaZoom?: (zoomed: boolean) => void
  onRegenerateSkatepark?: () => void
}

export type TunerProps = TunerTopologyProps &
  TunerVfxProps &
  TunerPowerProps &
  TunerAngelProps &
  TunerDebugTelemetryProps &
  TunerOrbitProps &
  TunerPauseProps &
  TunerGalleryDomainProps &
  TunerAboutDomainProps &
  TunerMarblesDomainProps
