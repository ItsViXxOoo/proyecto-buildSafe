import { useEffect } from 'react'

const selector = '[data-aviso-error], [role="alert"]'
const modal = '[role="dialog"][aria-modal="true"], dialog[open]'
const oculto = '[hidden], [inert], [aria-hidden="true"], .aviso-anuncio'

function esVisible(elemento: HTMLElement) {
  return elemento.isConnected && elemento.getClientRects().length > 0 &&
    getComputedStyle(elemento).visibility === 'visible' && !elemento.closest(oculto)
}

function cabeEnVista(elemento: HTMLElement) {
  const rect = elemento.getBoundingClientRect()
  const encabezado = document.querySelector<HTMLElement>('.site-header')
  const viewport = window.visualViewport
  const inicioVista = viewport?.offsetTop ?? 0
  let arriba = Math.max(inicioVista, encabezado?.getBoundingClientRect().bottom ?? 0)
  let abajo = inicioVista + (viewport?.height ?? window.innerHeight)
  for (let padre = elemento.parentElement; padre; padre = padre.parentElement) {
    if (/^(auto|scroll|hidden|clip|overlay)$/.test(getComputedStyle(padre).overflowY) &&
        padre !== document.body && padre !== document.documentElement) {
      const limites = padre.getBoundingClientRect()
      arriba = Math.max(arriba, limites.top + padre.clientTop)
      abajo = Math.min(abajo, limites.top + padre.clientTop + padre.clientHeight)
    }
  }
  return rect.top >= arriba && rect.bottom <= abajo
}

export function DesplazarAlError() {
  useEffect(() => {
    const raiz = document.querySelector<HTMLElement>('.auth-layout-content')
    if (!raiz) return
    const pendientes = new Set<HTMLElement>()
    let cuadro = 0

    function registrar(elemento: HTMLElement) {
      pendientes.add(elemento.closest<HTMLElement>('[data-aviso-error]') ?? elemento)
    }

    function revisar() {
      cuadro = 0
      const dialogo = [...document.querySelectorAll<HTMLElement>(modal)].filter(esVisible).at(-1)
      const aviso = [...pendientes].find((elemento) =>
        elemento.textContent?.trim() && esVisible(elemento) &&
        (!dialogo || dialogo.contains(elemento)),
      )
      pendientes.clear()
      if (aviso && !cabeEnVista(aviso)) {
        aviso.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' })
      }
    }

    function programar() {
      if (pendientes.size && !cuadro) cuadro = requestAnimationFrame(revisar)
    }

    const observador = new MutationObserver((mutaciones) => {
      for (const { target, addedNodes } of mutaciones) {
        const origen = target instanceof Element ? target : target.parentElement
        const aviso = origen?.closest<HTMLElement>(selector)
        if (aviso) registrar(aviso)
        for (const nodo of addedNodes) {
          if (!(nodo instanceof HTMLElement)) continue
          if (nodo.matches(selector)) registrar(nodo)
          nodo.querySelectorAll<HTMLElement>(selector).forEach(registrar)
        }
      }
      programar()
    })

    observador.observe(raiz, { childList: true, characterData: true, subtree: true })
    raiz.querySelectorAll<HTMLElement>(selector).forEach(registrar)
    programar()
    return () => {
      observador.disconnect()
      cancelAnimationFrame(cuadro)
    }
  }, [])
  return null
}
