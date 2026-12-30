import { useState } from 'react'
import { customServices } from '../../data/customServices'
import CustomServiceRow from './CustomServiceRow'
import './customServices.css'

const scaleWeeks = Math.max(...customServices.map((service) => service.timelineWeeks[1]))

export default function CustomServiceList({ onGetQuote, onPreview }) {
  const [openIds, setOpenIds] = useState(() => new Set())

  const toggle = (id) => {
    setOpenIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="service-list">
      <h1 className="service-list__heading">Custom software</h1>
      <ul className="service-list__rows">
        {customServices.map((service, index) => (
          <CustomServiceRow
            key={service.id}
            service={service}
            scaleWeeks={scaleWeeks}
            expanded={openIds.has(service.id)}
            onToggle={() => toggle(service.id)}
            onGetQuote={() => onGetQuote(service.id)}
            onPreview={() => onPreview?.(index)}
          />
        ))}
      </ul>
    </div>
  )
}
