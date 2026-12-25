import {
  metaCategoria,
  type CategoriaSlug,
  type EstadoSlot,
  type Seleccion,
} from '../lib/compat-local'
import { ComponenteFoto } from './ComponenteFoto'
import { ORDEN_RECOMENDADO } from './restricciones'
import { IconoInterfaz } from '../components/IconoInterfaz'

interface CategoriasNavProps {
  categoria: CategoriaSlug
  seleccion: Seleccion
  estados: Record<CategoriaSlug, EstadoSlot>
  onCambiar: (slug: CategoriaSlug) => void
}

const ICONO_ESTADO: Record<EstadoSlot['tipo'], string> = {
  vacio: 'radio_button_unchecked',
  ok: 'check_circle',
  advertencia: 'warning',
  'sin-datos': 'info',
  error: 'cancel',
}

const ICONO_CATEGORIA: Record<string, string> = {
  developer_board: 'grid_view',
  memory_alt: 'view_stream',
  video_camera_back: 'aspect_ratio',
  hard_drive: 'bookmark',
}

/** Stepper de las 8 categorías en el orden que respeta las dependencias. */
export function CategoriasNav({
  categoria,
  seleccion,
  estados,
  onCambiar,
}: CategoriasNavProps) {
  const elegidos = ORDEN_RECOMENDADO.filter((slug) => seleccion[slug]).length

  return (
    <aside className="avanzado-categorias" aria-label="Pasos del montaje">
      <div className="avanzado-stepper-head">
        <div>
          <span className="avanzado-stepper-titulo">Pasos del montaje</span>
          <span className="avanzado-stepper-sub">Orden recomendado</span>
        </div>
        <span className="avanzado-stepper-contador">{elegidos}/8</span>
      </div>

      <ol className="avanzado-stepper">
        {ORDEN_RECOMENDADO.map((slug, i) => {
          const cat = metaCategoria(slug)
          const comp = seleccion[slug]
          const estado = estados[slug]
          const activa = slug === categoria
          const clase = [
            'avanzado-categoria',
            activa ? 'activa' : '',
            comp ? 'elegida' : '',
            `estado-${estado.tipo}`,
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <li key={slug} className="avanzado-stepper-item">
              <button
                type="button"
                className={clase}
                onClick={() => onCambiar(slug)}
                aria-current={activa ? 'step' : undefined}
                title={comp ? `${cat.label}: ${comp.name}` : cat.label}
              >
                <span className="avanzado-paso" aria-hidden="true">
                  {i + 1}
                </span>

                {comp ? (
                  <ComponenteFoto
                    nombre={comp.name}
                    url={comp.image_url}
                    slug={slug}
                    tamano="xs"
                  />
                ) : (
                  <IconoInterfaz
                    nombre={ICONO_CATEGORIA[cat.icono] ?? cat.icono}
                    className="avanzado-categoria-icono"
                  />
                )}

                <span className="avanzado-categoria-texto">
                  <span className="avanzado-categoria-label">{cat.labelCorto}</span>
                  <span className="avanzado-categoria-sub">
                    {comp
                      ? comp.name
                      : estado.esencial
                        ? 'Obligatorio'
                        : 'Opcional'}
                  </span>
                </span>

                <span
                  className={`avanzado-categoria-estado ${estado.tipo}`}
                  title={estado.detalle ?? estado.etiqueta}
                >
                  <IconoInterfaz nombre={ICONO_ESTADO[estado.tipo]} />
                  <span className="avanzado-sr-only">{estado.etiqueta}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </aside>
  )
}
