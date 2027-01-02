import type { AdminDocumentField } from '@vshalpr/core'
import type { StaticPageDefinition } from '@vshalpr/static-pages'
import { z } from 'zod'

export const homeSectionKeys = ['about', 'projects', 'skills', 'contact'] as const
export type HomeSectionKey = (typeof homeSectionKeys)[number]

export const homeSectionMeta: Record<HomeSectionKey, { label: string; description: string }> = {
  about: {
    label: 'About',
    description: 'Hero introduction, biography, and optional primary link.',
  },
  projects: {
    label: 'Projects',
    description: 'Featured work, summaries, tech stacks, images, and links.',
  },
  skills: {
    label: 'Skills',
    description: 'Grouped areas of expertise and core technologies.',
  },
  contact: {
    label: 'Contact',
    description: 'Contact section copy, optional email/phone links, and social profiles.',
  },
}

export function parseHomeEditorSearch(input: unknown): { section?: HomeSectionKey | 'metadata' } {
  const value = input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
  const section = value.section
  if (section === 'metadata') return { section }
  if (typeof section === 'string' && (homeSectionKeys as readonly string[]).includes(section)) {
    return { section: section as HomeSectionKey }
  }
  return {}
}

export function splitCommaList(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function requiredText(label: string, maxLength: number) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(maxLength, `${label} must be ${maxLength} characters or fewer.`)
}

function optionalText(label: string, maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength, `${label} must be ${maxLength} characters or fewer.`)
}

function isHttpUrl(value: string) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function httpUrlSchema(label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(500, `${label} must be 500 characters or fewer.`)
    .refine(isHttpUrl, `${label} must be a valid http:// or https:// URL.`)
}

function optionalHttpUrlSchema(label: string) {
  return z
    .string()
    .trim()
    .max(500, `${label} must be 500 characters or fewer.`)
    .refine((value) => value === '' || isHttpUrl(value), `${label} must be a valid http:// or https:// URL.`)
}

function optionalPublicUrlOrPathSchema(label: string, allowLegacyPaths: boolean) {
  return z
    .string()
    .trim()
    .max(500, `${label} must be 500 characters or fewer.`)
    .refine(
      (value) => value === '' || isHttpUrl(value) || (
        value.startsWith('/') &&
        !value.startsWith('//') &&
        !/[\s\u0000-\u001f\u007f]/.test(value) &&
        (allowLegacyPaths || !value.includes('\\'))
      ),
      `${label} must be a valid http:// or https:// URL or a root-relative path starting with /.`,
    )
}

const createAboutSectionSchema = (allowLegacyPaths = false) => z
  .object({
    headline: requiredText('Headline', 120),
    role: requiredText('Role', 160),
    intro: requiredText('Intro', 400),
    heading: requiredText('About heading', 120),
    bio: requiredText('Biography', 2000),
    ctaLabel: optionalText('CTA label', 60),
    ctaUrl: optionalPublicUrlOrPathSchema('CTA URL', allowLegacyPaths),
  })
  .strict()
  .superRefine((value, ctx) => {
    const hasLabel = value.ctaLabel.length > 0
    const hasUrl = value.ctaUrl.length > 0
    if (hasLabel && !hasUrl) {
      ctx.addIssue({
        code: 'custom',
        path: ['ctaUrl'],
        message: 'CTA URL is required when a CTA label is set.',
      })
    } else if (!hasLabel && hasUrl) {
      ctx.addIssue({
        code: 'custom',
        path: ['ctaLabel'],
        message: 'CTA label is required when a CTA URL is set.',
      })
    }
  })

const createProjectItemSchema = (allowLegacyPaths = false) => z
  .object({
    title: requiredText('Project title', 120),
    summary: requiredText('Project summary', 200),
    description: requiredText('Project description', 1200),
    technologies: z
      .array(requiredText('Technology', 50))
      .min(1, 'Add at least one technology.')
      .max(15, 'Add at most 15 technologies.'),
    year: optionalText('Year', 20),
    imageUrl: optionalPublicUrlOrPathSchema('Image URL', allowLegacyPaths),
    imageAlt: optionalText('Image alt text', 160),
    liveUrl: optionalHttpUrlSchema('Live URL'),
    repoUrl: optionalHttpUrlSchema('Repository URL'),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.imageUrl.length > 0 && value.imageAlt.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['imageAlt'],
        message: 'Image alt text is required when an image URL is set.',
      })
    }
  })

const createProjectsSectionSchema = (itemSchema: ReturnType<typeof createProjectItemSchema>) => z
  .object({
    heading: requiredText('Projects heading', 120),
    intro: optionalText('Projects intro', 400),
    items: z
      .array(itemSchema)
      .min(1, 'Include at least one project.')
      .max(12, 'Include at most 12 projects.'),
  })
  .strict()

export const aboutSectionSchema = createAboutSectionSchema()
export const projectItemSchema = createProjectItemSchema()
export const projectsSectionSchema = createProjectsSectionSchema(projectItemSchema)
export const storedProjectsSectionSchema = createProjectsSectionSchema(createProjectItemSchema(true))

const storedUrlSectionSchemas = {
  about: createAboutSectionSchema(true),
  projects: storedProjectsSectionSchema,
}

export const skillIconKeys = ['mobile', 'monitor', 'cloud', 'dns', 'animation', 'stadia', 'palette'] as const
export type SkillIconKey = (typeof skillIconKeys)[number]

export const skillIconLabels: Record<SkillIconKey, string> = {
  mobile: 'Mobile',
  monitor: 'Monitor',
  cloud: 'Cloud',
  dns: 'Backend / Servers',
  animation: 'Animation',
  stadia: 'Gamepad',
  palette: 'Design',
}

export function resolveSkillIcon(icon: SkillIconKey | undefined, title: string): SkillIconKey {
  if (icon && (skillIconKeys as readonly string[]).includes(icon)) {
    return icon
  }
  const normalized = title.toLowerCase()
  if (/\b(mobile|android|ios|expo|flutter|react native)\b/.test(normalized)) return 'mobile'
  if (/\b(cloud|deploy\w*|docker|linux|infra\w*|devops|cloudflare|vercel)\b/.test(normalized)) return 'cloud'
  if (/\b(game|games|unity|unreal|godot|physics)\b/.test(normalized)) return 'stadia'
  if (/\b(animat\w*|motion|gsap|shader|3d|three\.?js)\b/.test(normalized)) return 'animation'
  if (/\b(backend|server|database|databases|sql|postgres\w*|mongo\w*|node\.?js|express|api|apis|dns)\b/.test(normalized)) return 'dns'
  if (/\b(design|designing|figma|ui|ux|palette)\b/.test(normalized)) return 'palette'
  return 'monitor'
}

export const skillGroupSchema = z
  .object({
    title: requiredText('Group title', 120),
    description: requiredText('Group description', 500),
    icon: z.enum(skillIconKeys).optional(),
    skills: z
      .array(requiredText('Skill', 50))
      .min(1, 'Add at least one skill.')
      .max(20, 'Add at most 20 skills.'),
  })
  .strict()

export const skillsSectionSchema = z
  .object({
    heading: requiredText('Skills heading', 120),
    intro: optionalText('Skills intro', 400),
    groups: z
      .array(skillGroupSchema)
      .min(1, 'Include at least one skill group.')
      .max(12, 'Include at most 12 skill groups.'),
  })
  .strict()

export const socialLinkSchema = z
  .object({
    label: requiredText('Link label', 60),
    url: httpUrlSchema('Social link URL'),
  })
  .strict()

export const contactSectionSchema = z
  .object({
    heading: requiredText('Contact heading', 120),
    intro: requiredText('Contact intro', 500),
    email: z
      .string()
      .trim()
      .max(254, 'Email must be 254 characters or fewer.')
      .refine(
        (value) => value === '' || z.email().safeParse(value).success,
        'Enter a valid email address.',
      ),
    phone: optionalText('Phone', 40)
      .refine((value) => {
        if (value === '' || value.length > 40) return true
        const base = value.replace(/\s*(?:ext\.?|x)\s*\d+$/i, '').trim()
        if (!base) return false
        const openParens = (base.match(/\(/g) ?? []).length
        const closeParens = (base.match(/\)/g) ?? []).length
        if (openParens !== closeParens) return false
        return /^(?:\+?[\d(])[\d\s().-]*\d$|^\+?\d$/.test(base)
      }, 'Enter a valid phone number.')
      .optional(),
    submitLabel: requiredText('Submit button label', 60),
    socialLinks: z
      .array(socialLinkSchema)
      .max(8, 'Include at most 8 social links.'),
  })
  .strict()

export type AboutSection = z.infer<typeof aboutSectionSchema>
export type ProjectItem = z.infer<typeof projectItemSchema>
export type ProjectsSection = z.infer<typeof projectsSectionSchema>
export type SkillGroup = z.infer<typeof skillGroupSchema>
export type SkillsSection = z.infer<typeof skillsSectionSchema>
export type SocialLink = z.infer<typeof socialLinkSchema>
export type ContactSection = z.infer<typeof contactSectionSchema>

export type HomeSections = {
  about: AboutSection
  projects: ProjectsSection
  skills: SkillsSection
  contact: ContactSection
}

export const homeSectionSchemas = {
  about: aboutSectionSchema,
  projects: projectsSectionSchema,
  skills: skillsSectionSchema,
  contact: contactSectionSchema,
} as const

export const defaultHomeSections: HomeSections = {
  about: {
    headline: 'Vishal Pawar',
    role: 'Full-Stack Developer & Indie Game Developer',
    intro: 'Passionate about creating reliable web applications and intuitive interactive digital experiences.',
    heading: 'Turning Concepts into Code',
    bio: 'I am a full-stack developer with a strong interest in game development, dedicated to building responsive web applications and efficient backend systems that blend clean engineering with thoughtful user experience.',
    ctaLabel: 'Download Resume',
    ctaUrl: '/resume/Vishal_Pawar_Resume_2025.pdf',
  },
  projects: {
    heading: 'Highlighting My Best Work',
    intro: 'Selected projects spanning full-stack web apps, reusable packages, and indie game development.',
    items: [
      {
        title: 'Gully Score',
        summary: 'Offline-first Android app for scoring gully cricket matches.',
        description:
          'A native Android cricket scoring app built with Kotlin and Jetpack Compose for local gully matches. Supports ball-by-ball scoring (runs, wides, no-balls, byes, leg-byes, and wickets), undo/redo, live run rate and target tracking, customizable match rules (team size, overs, last-player-bats, and extras), coin toss animation, match history, and resume/rematch flows persisted locally with Room.',
        technologies: ['Kotlin', 'Jetpack Compose', 'Material 3', 'Room', 'Navigation 3', 'KSP', 'Android'],
        year: '2026',
        imageUrl: '/portfolio/projects/gully-score.webp',
        imageAlt: 'Gully Score Android app displayed on a smartphone mockup',
        liveUrl: '',
        repoUrl: 'https://github.com/vshalpr/gully-score',
      },
      {
        title: 'Personal Portfolio',
        summary: 'Full-stack portfolio with a custom admin dashboard and modular packages.',
        description:
          'A full-stack portfolio built with TanStack Start and deployed on Cloudflare Workers. Features a custom owner dashboard for editing and publishing Home sections and SEO metadata, a contact inbox with Cloudflare Turnstile and Resend email notifications, and reusable @vshalpr/* packages powered by PostgreSQL, Drizzle ORM, and Better Auth.',
        technologies: [
          'TanStack Start',
          'React',
          'TypeScript',
          'Tailwind CSS',
          'PostgreSQL',
          'Drizzle ORM',
          'Better Auth',
          'Cloudflare Workers',
          'Resend',
          'Three.js',
          'GSAP',
        ],
        year: '2026',
        imageUrl: '/portfolio/projects/personal-portfolio.webp',
        imageAlt: 'Personal Portfolio hero section displayed on a laptop mockup',
        liveUrl: '',
        repoUrl: 'https://github.com/vshalpr/personal-portfolio',
      },
      {
        title: 'Shadow Sphere',
        summary: '2D physics-based Unity platformer built with URP.',
        description:
          'A 2D physics-based platformer built in Unity 6 with the Universal Render Pipeline (URP), Cinemachine, and the new Input System. Navigate a rolling sphere past moving blades, spikes, lava pools, and illusory walls while collecting rotating pickups and triggering destructible box physics.',
        technologies: ['Unity 6', 'C#', 'URP', 'Cinemachine', 'Input System', '2D Physics'],
        year: '2024',
        imageUrl: '/portfolio/projects/shadow-sphere.webp',
        imageAlt: 'Shadow Sphere 2D Unity platformer displayed on a smartphone mockup',
        liveUrl: '',
        repoUrl: '',
      },
    ],
  },
  skills: {
    heading: 'Areas of Expertise',
    intro: 'Core technologies and disciplines I use to take products from idea to production.',
    groups: [
      {
        title: 'Full-Stack Development',
        description:
          'Building scalable, end-to-end applications with modern frameworks, robust APIs, and reliable database architectures.',
        icon: 'monitor',
        skills: ['TypeScript', 'React.js', 'Next.js', 'Node.js', 'PostgreSQL', 'Drizzle ORM', 'REST APIs'],
      },
      {
        title: 'Mobile App Development',
        description:
          'Developing native and cross-platform mobile applications with intuitive interfaces and seamless user experiences.',
        icon: 'mobile',
        skills: ['React Native', 'Expo', 'Kotlin', 'Jetpack Compose', 'Room'],
      },
      {
        title: 'Cloud & Deployment',
        description:
          'Deploying and managing applications with containerized infrastructure, cloud services, and secure production environments.',
        icon: 'cloud',
        skills: ['Docker', 'Linux', 'Cloudflare', 'Vercel', 'Supabase', 'Caddy'],
      },
      {
        title: 'Game Development',
        description:
          'Creating interactive 2D and 3D experiences through gameplay programming, 3D modelling, and optimized game mechanics.',
        icon: 'stadia',
        skills: ['Unity', 'C#', 'C++', 'Blender', '3D Modelling'],
      },
    ],
  },
  contact: {
    heading: 'Let’s Explore New Possibilities',
    intro: 'Have a question or project idea? Send a message through the form below and let’s connect.',
    email: 'vishalpawar1784@gmail.com',
    submitLabel: 'Send message',
    socialLinks: [
      { label: 'GitHub', url: 'https://github.com/vshalpr' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/vshalpr/' },
    ],
  },
}

const aboutFields: readonly AdminDocumentField[] = [
  { key: 'headline', label: 'Headline', type: 'text', required: true },
  { key: 'role', label: 'Role', type: 'text', required: true },
  { key: 'intro', label: 'Intro', type: 'textarea', required: true },
  { key: 'heading', label: 'About heading', type: 'text', required: true },
  { key: 'bio', label: 'Biography', type: 'textarea', required: true },
  { key: 'ctaLabel', label: 'CTA label', type: 'text' },
  { key: 'ctaUrl', label: 'CTA URL', type: 'url' },
]

const projectsFields: readonly AdminDocumentField[] = [
  { key: 'heading', label: 'Projects heading', type: 'text', required: true },
  { key: 'intro', label: 'Projects intro', type: 'textarea' },
  {
    key: 'items',
    label: 'Projects',
    type: 'repeatable',
    minItems: 1,
    maxItems: 12,
    itemFields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'summary', label: 'Summary', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'textarea', required: true },
      { key: 'technologies', label: 'Technologies', type: 'text', required: true, valueType: 'string[]' },
      { key: 'year', label: 'Year', type: 'text' },
      { key: 'imageUrl', label: 'Image URL', type: 'url' },
      { key: 'imageAlt', label: 'Image alt text', type: 'text' },
      { key: 'liveUrl', label: 'Live URL', type: 'url' },
      { key: 'repoUrl', label: 'Repository URL', type: 'url' },
    ],
  },
]

const skillsFields: readonly AdminDocumentField[] = [
  { key: 'heading', label: 'Skills heading', type: 'text', required: true },
  { key: 'intro', label: 'Skills intro', type: 'textarea' },
  {
    key: 'groups',
    label: 'Skill groups',
    type: 'repeatable',
    minItems: 1,
    maxItems: 12,
    itemFields: [
      { key: 'title', label: 'Group title', type: 'text', required: true },
      { key: 'description', label: 'Group description', type: 'textarea', required: true },
      {
        key: 'icon',
        label: 'Icon',
        type: 'select',
        options: skillIconKeys.map((value) => ({ label: skillIconLabels[value], value })),
      },
      { key: 'skills', label: 'Skills', type: 'text', required: true, valueType: 'string[]' },
    ],
  },
]

const contactFields: readonly AdminDocumentField[] = [
  { key: 'heading', label: 'Contact heading', type: 'text', required: true },
  { key: 'intro', label: 'Contact intro', type: 'textarea', required: true },
  { key: 'email', label: 'Contact email', type: 'text' },
  { key: 'phone', label: 'Phone', type: 'text' },
  { key: 'submitLabel', label: 'Submit button label', type: 'text', required: true },
  {
    key: 'socialLinks',
    label: 'Social links',
    type: 'repeatable',
    maxItems: 8,
    itemFields: [
      { key: 'label', label: 'Label', type: 'text', required: true },
      { key: 'url', label: 'URL', type: 'url', required: true },
    ],
  },
]

export const homePage: StaticPageDefinition = {
  key: 'home',
  label: 'Home',
  schemaVersion: 1,
  publicPaths: ['/'],
  defaults: {
    sections: defaultHomeSections,
  },
  tabs: [
    {
      key: 'about',
      label: 'About',
      sections: [
        {
          key: 'about',
          label: 'About',
          fields: aboutFields,
          schema: aboutSectionSchema,
          defaults: defaultHomeSections.about,
        },
      ],
    },
    {
      key: 'projects',
      label: 'Projects',
      sections: [
        {
          key: 'projects',
          label: 'Projects',
          fields: projectsFields,
          schema: projectsSectionSchema,
          defaults: defaultHomeSections.projects,
        },
      ],
    },
    {
      key: 'skills',
      label: 'Skills',
      sections: [
        {
          key: 'skills',
          label: 'Skills',
          fields: skillsFields,
          schema: skillsSectionSchema,
          defaults: defaultHomeSections.skills,
        },
      ],
    },
    {
      key: 'contact',
      label: 'Contact',
      sections: [
        {
          key: 'contact',
          label: 'Contact',
          fields: contactFields,
          schema: contactSectionSchema,
          defaults: defaultHomeSections.contact,
        },
      ],
    },
  ],
}

// ReLicore validates the whole draft on section saves. Only the section being
// written must use strict URL validation so legacy sections can be repaired one at a time.
export function homePageForDraftMutation(sectionKey?: HomeSectionKey): StaticPageDefinition {
  return {
    ...homePage,
    tabs: homePage.tabs.map((tab) => ({
      ...tab,
      sections: tab.sections.map((section) => {
        const key = section.key
        if (key === sectionKey || (key !== 'about' && key !== 'projects')) return section
        return { ...section, schema: storedUrlSectionSchemas[key] }
      }),
    })),
  }
}

export function extractHomeSections(documentContent: unknown): HomeSections {
  const sections =
    documentContent && typeof documentContent === 'object' && 'sections' in documentContent
      ? (documentContent as { sections?: Record<string, unknown> }).sections ?? {}
      : {}

  const about = storedUrlSectionSchemas.about.safeParse(sections.about)
  const projects = storedUrlSectionSchemas.projects.safeParse(sections.projects)
  const skills = skillsSectionSchema.safeParse(sections.skills)
  const contact = contactSectionSchema.safeParse(sections.contact)

  return {
    about: about.success ? about.data : defaultHomeSections.about,
    projects: projects.success ? projects.data : defaultHomeSections.projects,
    skills: skills.success ? skills.data : defaultHomeSections.skills,
    contact: contact.success ? contact.data : defaultHomeSections.contact,
  }
}

export function normalizeHomeSection<K extends HomeSectionKey>(
  key: K,
  value: HomeSections[K],
): HomeSections[K] {
  switch (key) {
    case 'about': {
      const about = value as AboutSection
      return {
        headline: about.headline.trim(),
        role: about.role.trim(),
        intro: about.intro.trim(),
        heading: about.heading.trim(),
        bio: about.bio.trim(),
        ctaLabel: about.ctaLabel.trim(),
        ctaUrl: about.ctaUrl.trim(),
      } as HomeSections[K]
    }
    case 'projects': {
      const projects = value as ProjectsSection
      return {
        heading: projects.heading.trim(),
        intro: projects.intro.trim(),
        items: projects.items.map((item) => ({
          title: item.title.trim(),
          summary: item.summary.trim(),
          description: item.description.trim(),
          technologies: item.technologies.map((tech) => tech.trim()).filter(Boolean),
          year: item.year.trim(),
          imageUrl: item.imageUrl.trim(),
          imageAlt: item.imageAlt.trim(),
          liveUrl: item.liveUrl.trim(),
          repoUrl: item.repoUrl.trim(),
        })),
      } as HomeSections[K]
    }
    case 'skills': {
      const skills = value as SkillsSection
      return {
        heading: skills.heading.trim(),
        intro: skills.intro.trim(),
        groups: skills.groups.map((group) => ({
          title: group.title.trim(),
          description: group.description.trim(),
          ...(group.icon ? { icon: group.icon } : {}),
          skills: group.skills.map((skill) => skill.trim()).filter(Boolean),
        })),
      } as HomeSections[K]
    }
    case 'contact': {
      const contact = value as ContactSection
      const phone = contact.phone?.trim() ?? ''
      return {
        heading: contact.heading.trim(),
        intro: contact.intro.trim(),
        email: contact.email.trim(),
        ...(phone ? { phone } : {}),
        submitLabel: contact.submitLabel.trim(),
        socialLinks: contact.socialLinks.map((link) => ({
          label: link.label.trim(),
          url: link.url.trim(),
        })),
      } as HomeSections[K]
    }
  }
}

function canonicalHomeSections(sections: HomeSections): HomeSections {
  return {
    about: normalizeHomeSection('about', sections.about),
    projects: normalizeHomeSection('projects', sections.projects),
    skills: normalizeHomeSection('skills', sections.skills),
    contact: normalizeHomeSection('contact', sections.contact),
  }
}

export function areHomeSectionValuesEqual<K extends HomeSectionKey>(
  key: K,
  a: HomeSections[K],
  b: HomeSections[K],
): boolean {
  return JSON.stringify(normalizeHomeSection(key, a)) === JSON.stringify(normalizeHomeSection(key, b))
}

export function areHomeSectionsEqual(a: HomeSections, b: HomeSections): boolean {
  return JSON.stringify(canonicalHomeSections(a)) === JSON.stringify(canonicalHomeSections(b))
}
