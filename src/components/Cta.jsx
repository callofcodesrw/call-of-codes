import Button from './Button'
import { useReveal } from '../lib/motion'
import { useContent } from '../lib/content'

/**
 * The closing band every page ends on. One decision per page, not four —
 * a page that offers a visitor five equal choices has really offered none.
 */
export default function Cta({
  title = 'Ready to build something real?',
  lede = 'Tell us where you are and what you are trying to make. We will tell you honestly whether we can help and how.',
  primary = { label: 'Apply now', to: '/apply' },
  secondary = { label: 'Talk to us', to: '/contact' },
}) {
  const ref = useReveal({ y: 24 })

  return (
    <section className="ctaband" ref={ref}>
      <div className="ctaband__inner">
        <h2>{title}</h2>
        <p>{lede}</p>
        <div className="ctaband__actions">
          <Button variant="primary" size="lg" to={primary.to} href={primary.href}>
            {primary.label}
          </Button>
          {secondary && (
            <Button variant="ghost" size="lg" to={secondary.to} href={secondary.href}>
              {secondary.label}
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

/** The education-platform CTA, wherever course content is being described. */
export function EdtechCta({ label = 'More info', className = '', variant = 'brand', size = 'md' }) {
  const { settings } = useContent()
  return (
    <Button href={settings.links.edtech} variant={variant} size={size} className={className}>
      {label}
    </Button>
  )
}
