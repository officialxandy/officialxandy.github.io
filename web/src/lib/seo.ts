import { useEffect } from 'react'
import { SITE } from '../data/site'

type Meta = {
  title: string
  description: string
  path: string
  image?: string
  type?: string
  jsonLd?: Record<string, unknown>
}

const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

const setLink = (rel: string, href: string) => {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function usePageMeta({ title, description, path, image, type = 'website', jsonLd }: Meta) {
  useEffect(() => {
    const fullTitle = path === '/' ? title : `${title} · ${SITE.name}`
    const url = `${SITE.url}${path}`
    const ogImage = image ? `${SITE.url}${image}` : `${SITE.url}/assets/og-image.jpg`

    document.title = fullTitle
    setMeta('name', 'description', description)
    setMeta('name', 'keywords', SITE.keywords.join(', '))
    setLink('canonical', url)

    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:type', type)
    setMeta('property', 'og:site_name', SITE.name)
    setMeta('property', 'og:locale', 'en_NG')
    setMeta('property', 'og:image', ogImage)
    setMeta('property', 'og:image:width', '1200')
    setMeta('property', 'og:image:height', '630')
    setMeta('property', 'og:image:alt', `${SITE.name} — ${SITE.tagline}`)

    setMeta('name', 'twitter:card', 'summary_large_image')
    setMeta('name', 'twitter:title', fullTitle)
    setMeta('name', 'twitter:description', description)
    setMeta('name', 'twitter:image', ogImage)

    document.querySelectorAll('script[data-page-jsonld]').forEach((n) => n.remove())
    if (jsonLd) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.dataset.pageJsonld = 'true'
      script.textContent = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }
  }, [title, description, path, image, type, jsonLd])
}

export const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: SITE.legalName,
  alternateName: ['OFFICIAL XANDY', 'Official Xandy', 'Official_xandy'],
  url: SITE.url,
  image: `${SITE.url}/assets/portrait.jpg`,
  jobTitle: 'Independent digital creator',
  description: SITE.description,
  nationality: { '@type': 'Country', name: 'Nigeria' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: SITE.school },
  homeLocation: { '@type': 'Place', name: 'Calabar, Nigeria' },
  knowsAbout: ['Web development', '3D web experiences', 'Artificial intelligence', 'African folklore', 'Digital storytelling'],
  sameAs: [
    'https://github.com/officialxandy',
    'https://www.youtube.com/@xandy_core',
    'https://www.facebook.com/profile.php?id=61595389551481',
  ],
}
