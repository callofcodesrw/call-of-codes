import { Link } from 'react-router-dom'
import Icon from '../lib/icons'
import { Mark } from './Logo'
import { useStagger } from '../lib/motion'

/**
 * The three doors — main platform, education, Arena — plus the A1A
 * relationship underneath. The point of the block is that the relationship
 * between the domains is deliberate, so each card carries its actual domain.
 */
export default function Ecosystem({ data }) {
  const ref = useStagger('.eco__card', { y: 22, stagger: 0.1 })

  return (
    <div className="eco">
      <div className="eco__grid" ref={ref}>
        {data.nodes.map((node) => {
          const external = /^https?:/.test(node.href)
          const inner = (
            <>
              <div className="eco__top">
                <Mark size={30} />
                <span className="eco__role">{node.role}</span>
              </div>
              <h3>{node.name}</h3>
              <p>{node.text}</p>
              <span className="eco__domain">
                {node.domain}
                <Icon name={external ? 'ArrowUpRight' : 'ArrowRight'} size={14} />
              </span>
            </>
          )

          return external ? (
            <a
              key={node.id}
              className="eco__card"
              href={node.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {inner}
            </a>
          ) : (
            <Link key={node.id} className="eco__card eco__card--self" to={node.href}>
              {inner}
            </Link>
          )
        })}
      </div>

      {data.partner && (
        <p className="eco__partner">
          Part of{' '}
          <a href={data.partner.href} target="_blank" rel="noopener noreferrer">
            {data.partner.name}
            <Icon name="ArrowUpRight" size={13} />
          </a>{' '}
          — {data.partner.text}
        </p>
      )}
    </div>
  )
}
