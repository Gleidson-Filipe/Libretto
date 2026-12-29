import { useEffect, useState } from "react";
import { Button } from "../../components/Button";
import type { WriteStage } from "./api";
import { progressOf, type Job } from "./jobs";

/** O que está sendo feito agora, numa frase curta. */
const doing: Record<WriteStage, string> = {
  estudo: "Vendo como falam nos vídeos do grupo",
  forma: "Planejando como contar",
  rascunho: "Escrevendo o texto",
  revisao: "Revisando o ritmo e os fatos",
  acabamento: "Tirando os vícios de escrita",
  fala: "Passando o texto para a fala",
};

/** Escrita do roteiro: uma barra que enche até o fim (pedido do usuário, 2026-12-28) e a etapa atual embaixo do título. */
export function Writing({ job, onCancel }: { job: Pick<Job, "stage" | "stageAt" | "usual">; onCancel: () => void }) {
  const { stage } = job;
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const done = Math.round(progressOf(job) * 1000) / 10;
  return (
    <div className="sc-writing">
      <span className="sc-progress" role="progressbar" aria-label="Escrita do roteiro" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(done)}>
        <i style={{ width: `${done}%` }} />
      </span>
      <div className="sc-writing-text" role="status">
        <h3>Escrevendo o roteiro</h3>
        <p>{doing[stage]}…</p>
      </div>
      <Button size="sm" className="sc-b11" onClick={onCancel}>
        Cancelar
      </Button>
    </div>
  );
}
