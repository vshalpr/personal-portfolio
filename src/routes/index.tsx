import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { PublicHome } from '../components/public-home'
import { aboutSectionSchema, extractHomeSections, skillsSectionSchema } from '../home-page'
import { getCanonicalOrigin } from '../server/canonical-origin.server'
import { readPublishedPage } from '../server/home-content.server'
import { readHomeMetadata } from '../server/home-metadata.server'
import publicHomeStyles from '../public-home.css?url'

const loadPublicHome = createServerFn({ method: 'GET' }).handler(async () => {
  if (!process.env.DATABASE_URL) return null
  const publication = await readPublishedPage('home')
  if (!publication) return null

  const { about } = extractHomeSections(publication.content)
  const validatedAbout = aboutSectionSchema.safeParse(about)
  const validatedSkills = skillsSectionSchema.safeParse(publication.content.sections.skills)
  const origin = getCanonicalOrigin() ?? new URL(getRequest().url).origin
  const { effective } = await readHomeMetadata(origin)

  return {
    about: validatedAbout.success ? validatedAbout.data : { ...about, ctaUrl: '', ctaLabel: '' },
    skills: validatedSkills.success ? validatedSkills.data : undefined,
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
  return <PublicHome about={data?.about} skills={data?.skills} />
}
