import { ArrowUpRightIcon, PanelsTopLeftIcon } from 'lucide-react'
import { useState } from 'react'
import type { ProjectItem, ProjectsSection } from '../home-page'
import { cn } from '../lib/utils'

const projectArtwork: Record<string, { file: string; alt: string }> = {
  'gully score': { file: 'gully-score.webp', alt: 'Gully Score Android app displayed on a smartphone mockup' },
  'personal portfolio': { file: 'personal-portfolio.webp', alt: 'Personal Portfolio hero section displayed on a laptop mockup' },
  'shadow sphere': { file: 'shadow-sphere.webp', alt: 'Shadow Sphere 2D Unity platformer displayed on a smartphone mockup' },
}

function ProjectArtwork({ project }: { project: ProjectItem }) {
  const [failedImage, setFailedImage] = useState<string>()
  const fallback = projectArtwork[project.title.toLowerCase()]
  const source = project.imageUrl || (fallback?.file ? `/portfolio/projects/${fallback.file}` : undefined)

  return (
    <div className="grid aspect-video place-items-center overflow-hidden rounded-[1.125rem] bg-linear-to-br from-neutral-900 to-neutral-950 ring-1 ring-white/10">
      {source && source !== failedImage ? (
        <img
          src={source}
          alt={project.imageUrl ? project.imageAlt : fallback?.alt}
          loading="lazy"
          decoding="async"
          className="size-full min-h-0 object-cover"
          onError={() => setFailedImage(source)}
        />
      ) : (
        <PanelsTopLeftIcon className="size-16 text-neutral-700 sm:size-24" aria-hidden="true" />
      )}
    </div>
  )
}

export function PublicProjectsSection({ projects, hasPrecedingSection }: {
  projects: ProjectsSection
  hasPrecedingSection: boolean
}) {
  const multi = projects.items.length > 1

  return (
    <section
      id="projects"
      aria-labelledby="public-projects-heading"
      className={cn('scroll-mt-22 pb-[clamp(8rem,14vw,12rem)] [--projects-gutter:max(clamp(1.25rem,4vw,3.5rem),calc((100vw-76rem)/2))]', !hasPrecedingSection && 'pt-[clamp(8rem,14vw,12rem)]')}
    >
      <div className="mb-6 grid justify-items-center gap-3 px-(--projects-gutter) text-center md:mb-10">
        <h2 id="public-projects-heading" tabIndex={-1} className="max-w-5xl scroll-mt-28 text-public-section">{projects.heading}</h2>
        {projects.intro && <p className="max-w-[36rem] text-pretty text-neutral-400">{projects.intro}</p>}
      </div>
      <div data-public-projects-pin={multi ? '' : undefined}>
        <div
          data-public-projects-rail={multi ? '' : undefined}
          role={multi ? 'region' : undefined}
          aria-label={multi ? 'Project cards' : undefined}
          tabIndex={multi ? 0 : undefined}
          className="@container focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-300 md:snap-x md:snap-mandatory md:overflow-x-auto md:overscroll-x-contain md:scroll-px-(--projects-gutter) md:data-[pinned]:snap-none md:data-[pinned]:overflow-x-hidden"
        >
          <ul className="flex flex-col gap-10 px-(--projects-gutter) py-3 md:w-max md:flex-row md:gap-[clamp(1.5rem,3.5vw,3.5rem)]">
            {projects.items.map((project, index) => (
              <li key={`${project.title}-${index}`} className="w-full min-w-0 md:w-[min(87cqw,clamp(34rem,62cqw,58rem))] md:shrink-0 md:snap-start">
                <article>
                  <ProjectArtwork project={project} />
                  <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                    <h3 className="max-w-full text-[clamp(1.5rem,2.75vw,2.5rem)] wrap-anywhere">{project.title}</h3>
                    {(project.liveUrl || project.repoUrl) && (
                      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                        {project.liveUrl && <ProjectLink href={project.liveUrl} label="Live site" title={project.title} />}
                        {project.repoUrl && <ProjectLink href={project.repoUrl} label="Source code" title={project.title} />}
                      </div>
                    )}
                  </div>
                  <ul aria-label={`${project.title} technologies`} className="mt-3 flex min-w-0 flex-wrap gap-2">
                    {project.technologies.map((technology, technologyIndex) => (
                      <li key={`${technology}-${technologyIndex}`} className="max-w-full rounded-full border border-white/10 bg-white/4 px-2.5 py-0.5 text-xs wrap-anywhere text-neutral-400">
                        {technology}
                      </li>
                    ))}
                  </ul>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function ProjectLink({ href, label, title }: { href: string; label: string; title: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-sm text-neutral-300 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-300"
    >
      {label}<span className="sr-only"> for {title} (opens in a new tab)</span>
      <ArrowUpRightIcon className="size-4" aria-hidden="true" />
    </a>
  )
}
