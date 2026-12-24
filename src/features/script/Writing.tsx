import { Button } from "../../components/Button";
import type { WriteStage } from "./api";

/** O que está sendo feito agora, numa frase curta. */
const doing: Record<WriteStage, string> = {
  estudo: "Vendo como falam nos vídeos do grupo",
  forma: "Planejando como contar",
  rascunho: "Escrevendo o texto",
  revisao: "Revisando o ritmo e os fatos",
  acabamento: "Tirando os vícios de escrita",
  fala: "Passando o texto para a fala",
};

/** Carregando da escrita: o mesmo desenho das outras esperas do app, com a etapa atual embaixo do título. */
export function Writing({ stage, onCancel }: { stage: WriteStage; onCancel: () => void }) {
  return (
    <div className="sc-writing loading-state">
      <span className="load-bar" aria-hidden="true" />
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
