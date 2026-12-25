import type { SelectHTMLAttributes } from 'react'
import { IconoInterfaz } from './IconoInterfaz'
import './selector.css'

export function Selector(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="selector">
      <select {...props} />
      <IconoInterfaz nombre="expand_more" className="selector-chevron" />
    </span>
  )
}
