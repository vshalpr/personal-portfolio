import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { PublicHome } from '../components/public-home'
import { aboutSectionSchema, contactSectionSchema, extractHomeSections, projectItemSchema, skillsSectionSchema, storedProjectsSectionSchema } from '../home-page'
import { getCanonicalOrigin } from '../server/canonical-origin.server'
import { readPublishedPage } from '../server/home-content.server'
import { readHomeMetadata } from '../server/home-metadata.server'
import { getTurnstileConfig } from '../server/turnstile.server'
import publicHomeStyles from '../public-home.css?url'

const loadPublicHome = createServerFn({ method: 'GET' }).handler(async () => {
  if (!process.env.DATABASE_URL) return null
  const publication = await readPublishedPage('home')
  if (!publication) return null

  const { about } = extractHomeSections(publication.content)
  const validatedAbout = aboutSectionSchema.safeParse(about)
  const validatedProjects = storedProjectsSectionSchema.safeParse(publication.content.sections.projects)
  const validatedSkills = skillsSectionSchema.safeParse(publication.content.sections.skills)
  const validatedContact = contactSectionSchema.safeParse(publication.content.sections.contact)
  const origin = getCanonicalOrigin() ?? new URL(getRequest().url).origin
  const { effective } = await readHomeMetadata(origin)
  const turnstileSiteKey = getTurnstileConfig()?.siteKey
  const currentYear = new Date().getFullYear()

  return {
    about: validatedAbout.success ? validatedAbout.data : { ...about, ctaUrl: '', ctaLabel: '' },
    projects: validatedProjects.success ? {
      ...validatedProjects.data,
      items: validatedProjects.data.items.map((project) => {
        const validated = projectItemSchema.safeParse(project)
        return validated.success ? validated.data : { ...project, imageUrl: '', imageAlt: '' }
      }),
    } : undefined,
    skills: validatedSkills.success ? validatedSkills.data : undefined,
    contact: validatedContact.success ? validatedContact.data : undefined,
    turnstileSiteKey,
    currentYear,
    metadata: effective,
  }
})

export const Route = createFileRoute('/')({
  loader: () => loadPublicHome(),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.metadata.title ?? 'Portfolio' },
      ...(loaderData?.metadata.description ? [{ name: 'description', content: loaderData.metadata.description }] : []),
      ...(!loaderData ? [{ name: 'robots', content: 'noindex' }] : []),
    ],
    links: [
      { rel: 'stylesheet', href: publicHomeStyles },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Elms+Sans:wght@400;500;600&family=Outfit:wght@400;500&display=swap' },
    ],
  }),
  component: Home,
})

function Home() {
  const data = Route.useLoaderData()
  return (
    <PublicHome
      about={data?.about}
      projects={data?.projects}
      skills={data?.skills}
      contact={data?.contact}
      turnstileSiteKey={data?.turnstileSiteKey}
      currentYear={data?.currentYear}
    />
  )
}
