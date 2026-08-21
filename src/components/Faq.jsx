import { useState } from 'react'
import Icon from '../lib/icons'

/**
 * Questions built on <button> + a real expanded region rather than a
 * <details> element, so the open state can be controlled (one at a time) and
 * still announce itself correctly.
 */
export default function Faq({ items }) {
  const [openId, setOpenId] = useState(items[0]?.id)

  return (
    <div className="faq">
      {items.map((item) => {
        const open = openId === item.id
        return (
          <div className={`faq__item${open ? ' is-open' : ''}`} key={item.id}>
            <h3>
              <button
                type="button"
                className="faq__q"
                aria-expanded={open}
                aria-controls={`faq-${item.id}`}
                onClick={() => setOpenId(open ? null : item.id)}
              >
                <span>{item.q}</span>
                <Icon name="ChevronDown" size={20} className="faq__chevron" />
              </button>
            </h3>
            <div className="faq__a" id={`faq-${item.id}`} hidden={!open}>
              <p>{item.a}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
