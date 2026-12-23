import {
  CheckCircle2,
  Cpu,
  Gamepad2,
  MemoryStick,
  ShieldCheck,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
// Tailwind se comparte con la landing (mismo chunk cacheado) sin cargarlo en
// el resto de la app. Los estilos de auth viven scopeados en auth.css.
import '../../styles/tailwind.css'
import '../../pages/auth.css'
// Foto: "Modern Gaming PC with LED Lighting" de Alexandre P. Junior (Pexels,
// licencia gratuita). Optimizada localmente a WebP para evitar hotlinks.
import authPc from '../../assets/auth-pc.webp'

type AuthShellProps = {
  title: string
  subtitle: string
  children: ReactNode
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-form-pane" aria-labelledby="auth-title">
          <div className="auth-form-inner">
            <Link to="/" className="auth-logo" aria-label="BuildSafe, ir al inicio">
              <span className="auth-logo-mark" aria-hidden="true">
                <ShieldCheck />
              </span>
              <span className="auth-logo-text">BuildSafe</span>
            </Link>

            <div className="auth-heading">
              <h1 id="auth-title">{title}</h1>
              <p>{subtitle}</p>
            </div>

            {children}
          </div>
        </section>

        <aside className="auth-visual-pane" aria-hidden="true">
          <img
            className="auth-visual-img"
            src={authPc}
            alt=""
            width={900}
            height={1350}
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
          <div className="auth-visual-overlay" />

          <span className="auth-visual-pill">
            <ShieldCheck />
            Compatibilidad verificada
          </span>

          <div className="auth-visual-card">
            <div className="auth-visual-card-head">
              <span className="auth-visual-card-icon">
                <CheckCircle2 />
              </span>
              <div>
                <p className="auth-visual-eyebrow">Modo Rápido · Paso 5 de 5</p>
                <p className="auth-visual-title">Tu PC recomendada</p>
              </div>
            </div>

            <ul className="auth-visual-parts">
              <li>
                <Cpu />
                Ryzen 5 5600
              </li>
              <li>
                <Gamepad2 />
                GeForce RTX 3060
              </li>
              <li>
                <MemoryStick />
                16 GB DDR4
              </li>
            </ul>

            <div className="auth-visual-foot">
              <span className="auth-visual-ok">
                <CheckCircle2 />
                8 reglas verificadas
              </span>
              <span className="auth-visual-price">US$ 1.000</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
