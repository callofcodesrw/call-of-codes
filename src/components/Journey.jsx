import { useStagger } from '../lib/motion'

/**
 * Idea → Planning → … → Present.
 *
 * An ordered list, because that is exactly what it is: the steps have a
 * sequence and a reader who cannot see the connecting line still gets it.
 * The line itself is drawn in CSS between the markers.
 */
export default function Journey({ stages }) {
  const ref = useStagger('.journey__step', { y: 18, stagger: 0.06 })

  return (
    <ol className="journey" ref={ref}>
      {stages.map((stage, index) => (
        <li className="journey__step" key={stage.id}>
          <div className="journey__marker">
            <span>{String(index + 1).padStart(2, '0')}</span>
          </div>
          <div className="journey__body">
            <h3>{stage.name}</h3>
            <p>{stage.text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
