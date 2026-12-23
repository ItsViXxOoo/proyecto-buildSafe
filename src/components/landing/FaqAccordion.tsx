import { Plus } from 'lucide-react'
import { useId, useState } from 'react'

export type FaqItem = {
  question: string
  answer: string
}

/**
 * Acordeón accesible inspirado en "Two-Column FAQ" de 21st.dev.
 * La apertura se anima con grid-template-rows (0fr → 1fr), sin medir alturas
 * por JS, y respeta prefers-reduced-motion desde home.css.
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0)
  const baseId = useId()

  return (
    <div className="tw:divide-y tw:divide-slate-200/80 tw:overflow-hidden tw:rounded-2xl tw:border tw:border-slate-200/80 tw:bg-white tw:shadow-soft">
      {items.map((item, i) => {
        const isOpen = open === i
        const buttonId = `${baseId}-faq-btn-${i}`
        const panelId = `${baseId}-faq-panel-${i}`

        return (
          <div key={item.question}>
            <h3 className="tw:m-0">
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="tw:flex tw:min-h-11 tw:w-full tw:items-center tw:justify-between tw:gap-4 tw:px-5 tw:py-5 tw:text-left tw:text-[15px] tw:font-semibold tw:text-slate-900 tw:transition-colors tw:duration-200 tw:hover:bg-slate-50 tw:focus-visible:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-inset tw:focus-visible:ring-brand-500 tw:sm:px-6"
              >
                <span>{item.question}</span>
                <span
                  aria-hidden="true"
                  className={`tw:flex tw:size-7 tw:flex-shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:transition-all tw:duration-300 ${
                    isOpen
                      ? 'tw:rotate-45 tw:bg-brand-600 tw:text-white'
                      : 'tw:bg-slate-100 tw:text-slate-600'
                  }`}
                >
                  <Plus className="tw:size-4" />
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              aria-hidden={!isOpen}
              inert={!isOpen}
              data-open={isOpen}
              className="home-faq-panel"
            >
              <div>
                <p className="tw:px-5 tw:pb-5 tw:text-[15px] tw:leading-relaxed tw:text-slate-600 tw:sm:px-6">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
