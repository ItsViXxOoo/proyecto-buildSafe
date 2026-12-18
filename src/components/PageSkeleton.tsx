export function PageSkeleton() {
  return (
    <div
      className="container page-skeleton"
      aria-busy="true"
      aria-label="Cargando contenido"
    >
      <div className="skeleton sk-eyebrow" />
      <div className="skeleton sk-title" />
      <div className="skeleton sk-subtitle" />
      <div className="sk-hero">
        <div className="skeleton sk-block" />
        <div className="skeleton sk-block" />
      </div>
      <div className="sk-cards">
        {[0, 1, 2].map((i) => (
          <div className="skeleton sk-card" key={i} />
        ))}
      </div>
    </div>
  )
}
