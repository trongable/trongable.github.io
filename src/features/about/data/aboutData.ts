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
    id: 'github',
    label: 'github',
    url: 'https://github.com/trongable',
  },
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
        text: `i'm trong nguyen. i'm a software engineer programming for ${totalYears} years total and ${proYears} years by trade.`,
      },
    ],
    [
      {
        text: 'much of my free time is spent bouldering, and occasionally, i noodle around on guitar, bass, and drums. i run ',
      },
      {
        text: DCHC_LINK.label,
        href: DCHC_LINK.url,
      },
      {
        text: ' and often find myself at local shows.',
      },
    ],
    [
      {
        text: "after years of professionally building usable software, this website isn't meant to be that. it's made as a form of self expression, showcasing my interests, drawing inspiration from them, and serving as a personal archive.",
      },
    ],
  ]
}
