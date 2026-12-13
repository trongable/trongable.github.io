export type TunerDomainKey = 'gallery' | 'about' | 'marbles' | 'bismuth' | 'home'

export interface TunerDomainMeta {
  geoSubtitle: string
  vfxSubtitle: string
  geoTabLabel: string
  vfxTabLabel: string
}

export const TUNER_DOMAIN_META: Record<TunerDomainKey, TunerDomainMeta> = {
  gallery: {
    geoSubtitle: 'Gallery Chamber 3D Laboratory',
    vfxSubtitle: 'VFX & Theme Controls',
    geoTabLabel: 'Gallery Chamber',
    vfxTabLabel: 'VFX & Theme',
  },
  about: {
    geoSubtitle: 'About 3D Text Laboratory',
    vfxSubtitle: 'VFX & Theme Controls',
    geoTabLabel: 'About Scene',
    vfxTabLabel: 'VFX & Theme',
  },
  marbles: {
    geoSubtitle: 'Marbles 3D Physics Laboratory',
    vfxSubtitle: 'VFX & Theme Controls',
    geoTabLabel: 'Marbles Scene',
    vfxTabLabel: 'VFX & Theme',
  },
  bismuth: {
    geoSubtitle: 'Bismuth Hopper Crystal Lab',
    vfxSubtitle: 'VFX & Theme Controls',
    geoTabLabel: 'Bismuth Lab',
    vfxTabLabel: 'VFX & Theme',
  },
  home: {
    geoSubtitle: '',
    vfxSubtitle: 'VFX & Glitch Controls',
    geoTabLabel: '3D Topologies',
    vfxTabLabel: 'VFX & Glitch',
  },
}

export function resolveTunerDomainKey(
  isGallery: boolean,
  isAbout: boolean,
  isMarbles: boolean,
  isBismuth = false
): TunerDomainKey {
  if (isGallery) return 'gallery'
  if (isAbout) return 'about'
  if (isMarbles) return 'marbles'
  if (isBismuth) return 'bismuth'
  return 'home'
}

export const HUD_PILL_SCENE_BADGES: Record<
  Exclude<TunerDomainKey, 'home'>,
  { testId: string; prefix: string; label: string }
> = {
  gallery: { testId: 'gallery-chamber-hud-pill', prefix: 'chamber:', label: 'gallery' },
  about: { testId: 'about-scene-hud-pill', prefix: 'scene:', label: 'about' },
  marbles: { testId: 'marbles-scene-hud-pill', prefix: 'scene:', label: 'marbles' },
  bismuth: { testId: 'bismuth-scene-hud-pill', prefix: 'scene:', label: 'bismuth' },
}
