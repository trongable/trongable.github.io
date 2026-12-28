import type { GeometryMode, AllGeometryParams } from '@/features/topologies/config/geometryConfig'
import type { ThemeId } from '@/context/ThemeContext'
import type { AngelContainerStyle } from '@/features/angel/data/angelContainerMeta'
import type { DistanceMetric, CoordFrame, CameraElevation } from '@/context/DebugDistanceContext'
import type { CameraAngles } from '@/features/scene/cameraMath'
import type { PowerMode } from '@/hooks/usePowerManager'
import type { GalleryChamberParams } from '@/features/gallery/data/galleryTunerConfig'
import type { AboutBioParams } from '@/features/about/data/aboutTunerConfig'
import type { MarblesSceneParams } from '@/features/marbles/data/marblesTunerConfig'
import type { AngelSceneParams, AngelThemeId } from '@/features/angel/data/angelTunerConfig'

export type TunerTabId = 'geo' | 'vfx'

interface TunerTopologyProps {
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

interface TunerVfxProps {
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

interface TunerPowerProps {
  powerMode?: PowerMode
  onPowerModeChange?: (mode: PowerMode) => void
  targetFps?: number | null
  targetDpr?: number | [number, number]
}

interface TunerAngelProps {
  angelContainer?: AngelContainerStyle
  onAngelContainerChange?: (style: AngelContainerStyle) => void
}

interface TunerDebugTelemetryProps {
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

interface TunerOrbitProps {
  cameraAngles?: CameraAngles
  onCameraAnglesChange?: (angles: CameraAngles) => void
  onResetCameraAngles?: () => void
}

interface TunerPauseProps {
  isPaused?: boolean
  onTogglePause?: (paused?: boolean) => void
}

interface TunerGalleryDomainProps {
  isGalleryPage?: boolean
  galleryParams?: GalleryChamberParams
  onGalleryParamChange?: <K extends keyof GalleryChamberParams>(
    key: K,
    val: GalleryChamberParams[K]
  ) => void
  onResetGalleryParams?: () => void
}

interface TunerAboutDomainProps {
  isAboutPage?: boolean
  aboutParams?: AboutBioParams
  onAboutParamChange?: <K extends keyof AboutBioParams>(
    key: K,
    val: AboutBioParams[K]
  ) => void
  onResetAboutParams?: () => void
}

interface TunerMarblesDomainProps {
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

interface TunerAngelDomainProps {
  isAngelPage?: boolean
  angelParams?: AngelSceneParams
  onAngelParamChange?: <K extends keyof AngelSceneParams>(
    key: K,
    val: AngelSceneParams[K]
  ) => void
  onResetAngelParams?: () => void
  angelThemeId?: AngelThemeId
  onAngelThemeChange?: (id: AngelThemeId) => void
  onAngelCustomColorChange?: (primaryHex: string) => void
  onDrawerOpenChange?: (isOpen: boolean) => void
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
  TunerMarblesDomainProps &
  TunerAngelDomainProps
