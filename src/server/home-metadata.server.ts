import { renderSitemapDocuments, SeoConflictError, SeoRepository, SeoServiceImpl, type SeoContentSource, type SeoResourceMetadata } from '@vshalpr/seo'
import { homePage } from '../home-page.ts'
import { getDatabase } from './auth.server.ts'
import { readPublishedPage } from './home-content.server.ts'

const sourceKey = 'static-pages'
const homeItem = { key: homePage.key, label: 'Home', path: '/' }

async function readHomeItem() {
  const publication = await readPublishedPage(homeItem.key)
  return { ...homeItem, published: publication !== null, updatedAt: publication?.publishedAt }
}

const homeSource: SeoContentSource = {
  key: sourceKey,
  label: 'Static pages',
  async list({ cursor, search, publishedOnly }) {
    if (cursor || (search && !homeItem.label.toLowerCase().includes(search.toLowerCase()))) {
      return { items: [], total: 0 }
    }
    const item = await readHomeItem()
    const items = publishedOnly && !item.published ? [] : [item]
    return { items, total: items.length }
  },
  get: async (key) => key === homeItem.key ? readHomeItem() : null,
  resolvePath: async (path) => path === homeItem.path ? readHomeItem() : null,
}

function getCanonicalOrigin() {
  const value = process.env.CANONICAL_ORIGIN?.trim()
  if (!value || !/^https:\/\/[^/?#@\\\s]+\/?$/i.test(value)) return null
  const url = URL.parse(value)
  return url?.origin ?? null
}

function getMetadataPreviewOrigin() {
  const canonicalOrigin = getCanonicalOrigin()
  if (canonicalOrigin) return canonicalOrigin
  const authUrl = process.env.BETTER_AUTH_URL
  if (!authUrl) throw new Error('Set BETTER_AUTH_URL for the dashboard metadata preview.')
  return new URL(authUrl).origin
}

function getSeoService(siteUrl = getMetadataPreviewOrigin()) {
  return new SeoServiceImpl(new SeoRepository(getDatabase()), {
    siteUrl,
    sources: [homeSource],
  })
}

export async function renderPortfolioSitemap() {
  const siteUrl = getCanonicalOrigin()
  if (!siteUrl) return null

  // Resolve only public portfolio routes. The SEO resolver excludes unpublished content.
  const home = await getSeoService(siteUrl).resolvePath(homeItem.path)
  const entries = home?.robots.index && home.sitemap.included && new URL(home.canonicalUrl).origin === siteUrl
    ? [{ url: home.canonicalUrl }]
    : []
  return renderSitemapDocuments(entries, siteUrl).root
}

function toEditorState({ override, effective }: SeoResourceMetadata) {
  return {
    title: override?.title ?? '',
    description: override?.description ?? '',
    revision: override?.revision ?? 0,
    effective: { title: effective.title, description: effective.description },
  }
}

export async function readHomeMetadata() {
  return toEditorState(await getSeoService().getResourceMetadata(sourceKey, homeItem.key))
}

export async function saveHomeMetadata(
  input: { title: string | null; description: string | null; expectedRevision: number },
  userId: string,
) {
  const seo = getSeoService()
  const { override } = await seo.getResourceMetadata(sourceKey, homeItem.key)
  if ((override?.revision ?? 0) !== input.expectedRevision) return { ok: false as const }

  try {
    const saved = await seo.saveMetadata(sourceKey, homeItem.key, {
      ...input,
      keywords: override?.keywords ? [...override.keywords] : null,
      canonicalUrl: override?.canonicalUrl ?? null,
      ogTitle: override?.ogTitle ?? null,
      ogDescription: override?.ogDescription ?? null,
      ogImageUrl: override?.ogImageUrl ?? null,
      ogImageAlt: override?.ogImageAlt ?? null,
      ogType: override?.ogType ?? null,
      index: override?.index ?? null,
      follow: override?.follow ?? null,
      sitemapIncluded: override?.sitemapIncluded ?? null,
      sitemapChangeFrequency: override?.sitemapChangeFrequency ?? null,
      sitemapPriority: override?.sitemapPriority ?? null,
    }, userId)
    return { ok: true as const, state: toEditorState(saved) }
  } catch (error) {
    if (error instanceof SeoConflictError) return { ok: false as const }
    throw error
  }
}
