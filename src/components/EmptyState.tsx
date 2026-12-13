import type { LucideIcon } from "lucide-react";

/** Pen: "Vazio / …" da linha 8 · Estados. Área rebaixada com ícone, título e uma frase. */
export function EmptyState({ icon: Icon, title, children, radius = 20 }: { icon: LucideIcon; title: string; children: React.ReactNode; radius?: number }) {
  return (
    <div className="empty-state" style={{ borderRadius: radius }}>
      <Icon />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
