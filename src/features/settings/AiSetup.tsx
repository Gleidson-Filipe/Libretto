import { ArrowRight } from "lucide-react";
import { Button } from "../../components/Button";
import type { ProviderId } from "./data";
import { AiProviders, useAiProviders } from "./AiProviders";
import "./settings.css";

/** Primeira abertura: conectar uma IA antes de criar o perfil. Dá para pular e fazer depois em Ajustes. */
export default function AiSetup({ onDone }: { onDone: () => void }) {
  const ai = useAiProviders();
  const first = (Object.keys(ai.ready) as ProviderId[]).find((id) => ai.ready[id]);

  function finish() {
    // Já havia uma IA conectada nesta máquina, mas não a que vem marcada de fábrica.
    if (first && !ai.ready[ai.main]) ai.setMain(first);
    // Um instante para a escolha ser gravada antes de a tela sair.
    setTimeout(onDone, 0);
  }

  return (
    <main className="main st-main st-setup">
      <header className="st-head">
        <div className="st-head-text">
          <h1 className="st-h1">Conecte a sua IA</h1>
          <p className="st-sub">O Libretto escreve com a IA que você já usa. Uma basta para começar; as outras podem entrar depois, em Ajustes.</p>
        </div>
      </header>
      <AiProviders ai={ai} />
      <footer className="st-foot">
        <button type="button" className="st-ghost" onClick={ai.detect}>
          Verificar de novo
        </button>
        <span className="spacer" />
        {!first && (
          <button type="button" className="st-ghost" onClick={onDone}>
            Agora não
          </button>
        )}
        <Button variant="primary" size="create" iconEnd={<ArrowRight />} disabled={!first || !!ai.step} onClick={finish}>
          Continuar
        </Button>
      </footer>
    </main>
  );
}
