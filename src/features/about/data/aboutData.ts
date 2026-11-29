export const PROGRAMMING_START_YEAR = 2006
export const PROFESSIONAL_START_YEAR = 2014

export interface BioLinkSpec {
  label: string
  url: string
}

export const DCHC_LINK: BioLinkSpec = {
  label: 'dc-hardcore.com',
  url: 'https://dc-hardcore.com',
}

export interface SocialLinkSpec {
  id: 'linkedin' | 'instagram' | 'github'
  label: string
  url: string
}

export const ABOUT_SOCIAL_LINKS: SocialLinkSpec[] = [
  {
    id: 'linkedin',
    label: 'linkedin',
    url: 'https://www.linkedin.com/in/trong-nguyen-77b60544/',
  },
  {
    id: 'instagram',
    label: 'instagram',
    url: 'https://www.instagram.com/trongable/',
  },
  {
    id: 'github',
    label: 'github',
    url: 'https://github.com/trongable',
  },
]

export interface BioStats {
  totalYears: number
  proYears: number
}

/**
 * Computes total programming years (since 2006) and professional years (since 2014).
 */
export function computeBioStats(referenceDate: Date = new Date()): BioStats {
  const currentYear = referenceDate.getFullYear()
  return {
    totalYears: Math.max(0, currentYear - PROGRAMMING_START_YEAR),
    proYears: Math.max(0, currentYear - PROFESSIONAL_START_YEAR),
  }
}

export interface BioParagraphSegment {
  text: string
  href?: string
}

/**
 * Builds the three bio paragraphs with dynamically computed experience years
 * and structured inline hyperlink segments for `dc-hardcore.com`.
 */
export function buildBioParagraphs(referenceDate: Date = new Date()): BioParagraphSegment[][] {
  const { totalYears, proYears } = computeBioStats(referenceDate)

  return [
    [
      {
        text: `i'm trong nguyen. i'm a software engineer and have been programming for ${totalYears} years total, ${proYears} by trade.`,
      },
    ],
    [
      {
        text: 'much of my free time is spent bouldering, and occasionally, i noodle around on guitar, bass, and drums. i also find myself at a lot of local shows and run ',
      },
      {
        text: DCHC_LINK.label,
        href: DCHC_LINK.url,
      },
      {
        text: '.',
      },
    ],
    [
      {
        text: "after years of professionally building usable software, this website is meant to be the opposite. it's made purely as a form of self expression, drawing inspiration from and showcasing some of my interests as well as serving as an archive. the archive isn't exhaustive. friends and family mean more than anything to me, but they're excepted from the archive as to avoid plastering their faces on the public internet.",
      },
    ],
  ]
}

export interface AboutMarbleSpec {
  id: string
  imageUrl: string
  imageAspect: number
  radius: number
  spawnX: number
  spawnZ: number
  spawnY: number
  forwardSpeed: number
  lateralDrift: number
  restitution: number
  swirlPhase: number
}

export const ABOUT_MARBLE_SPECS: AboutMarbleSpec[] = [
  {
    id: 'marble-01',
    imageUrl: '/images/about/marble-01.webp',
    imageAspect: 768 / 1024,
    radius: 0.26,
    spawnX: -1.35,
    spawnZ: -1.8,
    spawnY: 3.6,
    forwardSpeed: 1.85,
    lateralDrift: 0.16,
    restitution: 0.46,
    swirlPhase: 0.2,
  },
  {
    id: 'marble-02',
    imageUrl: '/images/about/marble-02.webp',
    imageAspect: 768 / 1024,
    radius: 0.35,
    spawnX: -0.55,
    spawnZ: -3.2,
    spawnY: 4.8,
    forwardSpeed: 1.65,
    lateralDrift: -0.1,
    restitution: 0.42,
    swirlPhase: 1.1,
  },
  {
    id: 'marble-03',
    imageUrl: '/images/about/marble-03.webp',
    imageAspect: 768 / 1024,
    radius: 0.21,
    spawnX: 0.4,
    spawnZ: -1.5,
    spawnY: 4.1,
    forwardSpeed: 2.05,
    lateralDrift: -0.14,
    restitution: 0.52,
    swirlPhase: 2.0,
  },
  {
    id: 'marble-04',
    imageUrl: '/images/about/marble-04.webp',
    imageAspect: 768 / 1020,
    radius: 0.39,
    spawnX: 1.15,
    spawnZ: -4.0,
    spawnY: 5.9,
    forwardSpeed: 1.55,
    lateralDrift: -0.18,
    restitution: 0.4,
    swirlPhase: 2.9,
  },
  {
    id: 'marble-05',
    imageUrl: '/images/about/marble-05.webp',
    imageAspect: 685 / 1024,
    radius: 0.29,
    spawnX: 1.55,
    spawnZ: -2.4,
    spawnY: 5.2,
    forwardSpeed: 1.75,
    lateralDrift: -0.2,
    restitution: 0.48,
    swirlPhase: 3.7,
  },
  {
    id: 'marble-06',
    imageUrl: '/images/about/marble-06.webp',
    imageAspect: 767 / 1024,
    radius: 0.32,
    spawnX: -1.1,
    spawnZ: -4.8,
    spawnY: 7.0,
    forwardSpeed: 1.7,
    lateralDrift: 0.18,
    restitution: 0.45,
    swirlPhase: 4.5,
  },
  {
    id: 'marble-07',
    imageUrl: '/images/about/marble-07.webp',
    imageAspect: 768 / 1024,
    radius: 0.23,
    spawnX: 0.65,
    spawnZ: -5.4,
    spawnY: 8.1,
    forwardSpeed: 1.95,
    lateralDrift: -0.12,
    restitution: 0.5,
    swirlPhase: 5.4,
  },
]

const BASE_MARBLE_RADII = [0.21, 0.24, 0.27, 0.30, 0.33, 0.36, 0.39]

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

/**
 * Randomizes marble photo order, radii, horizontal lanes, drop stagger heights,
 * and initial velocities on page load while keeping spacing physically clean.
 */
export function randomizeMarbleSpecs(
  baseSpecs: AboutMarbleSpec[] = ABOUT_MARBLE_SPECS,
  rng: () => number = Math.random
): AboutMarbleSpec[] {
  const shuffledMedia = shuffleArray(
    baseSpecs.map((s) => ({ id: s.id, imageUrl: s.imageUrl, imageAspect: s.imageAspect })),
    rng
  )
  const shuffledRadii = shuffleArray(BASE_MARBLE_RADII, rng)
  const laneOffsets = shuffleArray([-1.45, -0.95, -0.45, 0.0, 0.45, 0.95, 1.45], rng)

  return shuffledMedia.map((media, idx) => {
    const baseR = shuffledRadii[idx % shuffledRadii.length]
    const radius = Math.round((baseR + (rng() - 0.5) * 0.03) * 1000) / 1000
    const spawnX = laneOffsets[idx % laneOffsets.length] + (rng() - 0.5) * 0.22
    const spawnY = 3.5 + idx * 0.78 + rng() * 0.35
    const spawnZ = -5.4 + rng() * 3.8
    const forwardSpeed = 1.52 + rng() * 0.52
    const lateralDrift = (rng() - 0.5) * 0.36
    const restitution = 0.40 + rng() * 0.14
    const swirlPhase = rng() * Math.PI * 2

    return {
      id: media.id,
      imageUrl: media.imageUrl,
      imageAspect: media.imageAspect,
      radius,
      spawnX,
      spawnZ,
      spawnY,
      forwardSpeed,
      lateralDrift,
      restitution,
      swirlPhase,
    }
  })
}
