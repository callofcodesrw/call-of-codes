import { useEffect } from 'react'
import { defaults, links } from '../../content/defaults.js'

/**
 * Per-page head management.
 *
 * The prerenderer writes the same tags into the static HTML at build time, so
 * a crawler sees the right title and description before any JavaScript runs.
 * This hook keeps them correct as a visitor navigates the SPA.
 */

const SITE = defaults.settings.brand
const ORIGIN = links.main

export function useSeo({ title, description, path, image, type = 'website', jsonLd } = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} — ${SITE}` : `${SITE} — ${defaults.settings.tagline}`
    document.title = fullTitle

    const desc = description || defaults.settings.blurb
    const url = `${ORIGIN}${path || window.location.pathname}`
    const ogImage = `${ORIGIN}${image || '/og.png'}`

    meta('name', 'description', desc)
    meta('property', 'og:title', fullTitle)
    meta('property', 'og:description', desc)
    meta('property', 'og:url', url)
    meta('property', 'og:type', type)
    meta('property', 'og:image', ogImage)
    meta('property', 'og:site_name', SITE)
    meta('name', 'twitter:card', 'summary_large_image')
    meta('name', 'twitter:title', fullTitle)
    meta('name', 'twitter:description', desc)
    meta('name', 'twitter:image', ogImage)

    link('canonical', url)
    structuredData(jsonLd)
  }, [title, description, path, image, type, jsonLd])
}

function meta(attribute, key, value) {
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attribute, key)
    document.head.append(tag)
  }
  tag.setAttribute('content', value)
}

function link(rel, href) {
  let tag = document.head.querySelector(`link[rel="${rel}"]`)
  if (!tag) {
    tag = document.createElement('link')
    tag.setAttribute('rel', rel)
    document.head.append(tag)
  }
  tag.setAttribute('href', href)
}

function structuredData(data) {
  const existing = document.head.querySelector('script[data-page-jsonld]')
  if (existing) existing.remove()
  if (!data) return
  const tag = document.createElement('script')
  tag.type = 'application/ld+json'
  tag.dataset.pageJsonld = 'true'
  tag.textContent = JSON.stringify(data)
  document.head.append(tag)
}

/** The organisation record, used on the homepage and by the prerenderer. */
export function organisationJsonLd(settings = defaults.settings) {
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: settings.brand,
    url: ORIGIN,
    logo: `${ORIGIN}/icon-512.png`,
    description: settings.blurb,
    address: { '@type': 'PostalAddress', addressLocality: 'Kigali', addressCountry: 'RW' },
    sameAs: settings.social.map((entry) => entry.url),
    areaServed: 'Rwanda',
  }
}

export function courseJsonLd(program) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: program.title,
    description: program.summary,
    provider: { '@type': 'Organization', name: SITE, sameAs: ORIGIN },
    educationalLevel: program.level,
  }
}

export function faqJsonLd(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  }
}
