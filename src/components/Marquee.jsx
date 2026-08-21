/**
 * The scrolling band between sections. The list is duplicated so the strip
 * meets itself seamlessly, and the animation is pure CSS — a decorative
 * element should not hold a JavaScript frame budget, and `prefers-reduced-
 * motion` can then stop it in the stylesheet where it belongs.
 */
export default function Marquee({ items }) {
  const doubled = [...items, ...items]

  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee__track">
        {doubled.map((item, index) => (
          <span className="marquee__item" key={`${item}-${index}`}>
            {item}
            <i />
          </span>
        ))}
      </div>
    </div>
  )
}
