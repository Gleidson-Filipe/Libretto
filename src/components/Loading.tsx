/**
 * Carregando no lugar do conteúdo: área rebaixada, barrinha correndo, título e uma frase.
 * Regra (2026-12-18): toda tela que espera a IA ou a rede mostra isto onde o conteúdo vai aparecer,
 * e nunca o exemplo do pen como se fosse real.
 */
export function Loading({ title, children, radius = 14 }: { title: string; children?: React.ReactNode; radius?: number }) {
  return (
    <div className="empty-state loading-state t-loading" role="status" aria-live="polite" style={{ borderRadius: radius }}>
      <span className="load-bar" aria-hidden="true" />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}
