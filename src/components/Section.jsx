import { useReveal } from '../lib/motion'

/**
 * The page's rhythm in one component: an optional eyebrow, a heading, a lede,
 * then whatever the page puts inside. Using it everywhere is what keeps the
 * vertical spacing and heading scale consistent across fifteen pages.
 */
export default function Section({
  id,
  eyebrow,
  title,
  lede,
  align = 'left',
  width = 'default',
  tone,
  children,
  actions,
  as: Tag = 'section',
}) {
  const ref = useReveal({ y: 20 })

  return (
    <Tag id={id} className={`section section--${align} section--${width}${tone ? ` section--${tone}` : ''}`}>
      {(eyebrow || title || lede) && (
        <header className="section__head" ref={ref}>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          {title && <h2 className="section__title">{title}</h2>}
          {lede && <p className="section__lede">{lede}</p>}
          {actions && <div className="section__actions">{actions}</div>}
        </header>
      )}
      {children}
    </Tag>
  )
}

/** A page's opening block — the same shape as Section, one level louder. */
export function PageHero({ eyebrow, title, lede, children }) {
  return (
    <header className="pagehero">
      <div className="pagehero__inner">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="pagehero__title">{title}</h1>
        {lede && <p className="pagehero__lede">{lede}</p>}
        {children && <div className="pagehero__actions">{children}</div>}
      </div>
    </header>
  )
}
