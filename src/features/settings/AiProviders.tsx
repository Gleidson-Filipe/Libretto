import { useEffect, useRef, useState, type ReactNode } from "react";
import { Circle, CircleCheck, CircleDashed, CircleDot, KeyRound, Lock, Route as RouteIcon, Sparkle, Terminal, TriangleAlert, type LucideIcon } from "lucide-react";
import { Button } from "../../components/Button";
import { aiStatus, cancelConnectAi, connectAi, secrets, type ConnectStep, type ProviderStatus } from "../../lib/backend";
import { inTauri } from "../../lib/window";
import type { ProviderId } from "./data";
import { useStored } from "./stored";

/** Textos de cada cartão. */
const cards: { id: ProviderId; icon: LucideIcon; name: string; sub: string; connect: string; intro: string; switchHint?: string }[] = [
  {
    id: "claude",
    icon: Terminal,
    name: "Claude Code",
    sub: "usa a sua conta do Claude",
    connect: "Conectar com o Claude",
    intro: "O Libretto prepara tudo e abre a página da Anthropic. Você só entra na sua conta.",
    switchHint: "A troca vale também para o Claude Code usado fora do Libretto.",
  },
  {
    id: "antigravity",
    icon: Sparkle,
    name: "Antigravity CLI",
    sub: "usa o Gemini com a sua conta Google",
    connect: "Conectar com o Google",
    intro: "O Libretto prepara tudo e abre a página do Google. Você escolhe a conta que quiser.",
    switchHint: "A troca vale também para o Antigravity CLI usado fora do Libretto.",
  },
  {
    id: "openrouter",
    icon: RouteIcon,
    name: "OpenRouter",
    sub: "vários modelos, pago por uso",
    connect: "Conectar com o OpenRouter",
    intro: "Abre a página do OpenRouter. Você entra e autoriza; a chave vem sozinha para o cofre do Windows.",
  },
];

/** Fora do app (navegador), só para revisar a tela. */
const sample: ProviderStatus[] = [
  { id: "claude", installed: true, ready: true, version: "2.1.326 (Claude Code)", problem: null },
  { id: "antigravity", installed: false, ready: false, version: null, problem: null },
  { id: "openrouter", installed: true, ready: false, version: null, problem: null },
];

/** Situação das IAs, a principal e a conexão em andamento (uma por vez). */
export function useAiProviders() {
  const [main, setMain] = useStored<ProviderId>("libretto.settings.aiMain", "claude");
  const [found, setFound] = useState<ProviderStatus[]>([]);
  const [step, setStep] = useState<({ id: ProviderId } & ConnectStep) | null>(null);
  const [fail, setFail] = useState<{ id: ProviderId; text: string } | null>(null);

  const load = async () => {
    const list = inTauri ? await aiStatus() : sample;
    setFound(list);
    return list;
  };
  const detect = () => void load();
  useEffect(() => {
    detect();
    return cancelConnectAi;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** A primeira IA conectada vira a principal quando a principal atual não está pronta. */
  async function refresh(connected?: ProviderId) {
    const list = await load();
    const ok = (id: ProviderId) => !!list.find((x) => x.id === id)?.ready;
    if (connected && ok(connected)) setMain((m) => (ok(m) ? m : connected));
  }

  /** Trocar de conta no meio de uma conexão começa outra: a anterior termina calada. */
  const turn = useRef(0);

  async function connect(id: ProviderId, how: "" | "switch" | "console" = "") {
    const mine = ++turn.current;
    const current = () => turn.current === mine;
    setFail(null);
    setStep({ id, text: "Preparando", link: null });
    let connected: ProviderId | undefined;
    try {
      await connectAi(id, how, (s) => current() && setStep({ id, ...s }));
      connected = id;
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      if (current() && why !== "cancelado") setFail({ id, text: why });
    }
    if (!current()) return;
    await refresh(connected).catch(() => {});
    if (current()) setStep(null);
  }

  /** A chave vai direto para o cofre do Windows; nunca para o localStorage. */
  async function saveKey(key: string) {
    setFail(null);
    try {
      await secrets.set("openrouter", key);
      await refresh("openrouter");
    } catch (e) {
      setFail({ id: "openrouter", text: String(e instanceof Error ? e.message : e) });
    }
  }

  const status = (id: ProviderId) => found.find((x) => x.id === id);
  const ready = Object.fromEntries(cards.map((c) => [c.id, !!status(c.id)?.ready])) as Record<ProviderId, boolean>;
  return { main, setMain, status, ready, checked: found.length > 0, step, fail, connect, saveKey, detect };
}

type Ai = ReturnType<typeof useAiProviders>;

/** Os três cartões de IA: Ajustes › Inteligência artificial e a primeira abertura. */
export function AiProviders({ ai, claudeModel }: { ai: Ai; claudeModel?: ReactNode }) {
  const [pasting, setPasting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  /* Só na memória desta tela, até ir para o cofre. */
  const [key, setKey] = useState("");

  return (
    <div className="st-providers">
      {cards.map((c) => {
        const status = ai.status(c.id);
        const ready = ai.ready[c.id];
        const step = ai.step?.id === c.id ? ai.step : null;
        const fail = ai.fail?.id === c.id ? ai.fail.text : null;
        const busy = !!ai.step;
        const isMain = ai.main === c.id;
        return (
          <section key={c.id} className={isMain && ready ? "st-card st-provider active" : "st-card st-provider"}>
            <ProviderHead icon={c.icon} name={c.name} sub={c.sub} />
            <Status
              tone={ready ? "ok" : status?.problem ? "warn" : "off"}
              text={!status ? "Verificando…" : ready ? "Conectado" : /verificar/.test(status.problem ?? "") ? "O Google quer confirmar a conta" : "Não conectado"}
            />

            {ready && c.id === "claude" && claudeModel}
            {ready && status?.version && <span className="st-detected">{status.version}</span>}

            {step ? (
              <>
                <span className="st-run" role="status">
                  {step.link ? `${step.text}.` : `${step.text}…`}
                </span>
                <div className="st-provider-actions">
                  <Button size="head" onClick={cancelConnectAi}>
                    Cancelar
                  </Button>
                  {c.id === "antigravity" && step.link && (
                    <button type="button" className="st-ghost" title={c.switchHint} onClick={() => void ai.connect(c.id, "switch")}>
                      Usar outra conta
                    </button>
                  )}
                  {step.link && (
                    <button
                      type="button"
                      className="st-ghost"
                      onClick={() => void navigator.clipboard.writeText(step.link!).then(() => setCopied(step.link))}
                    >
                      {copied === step.link ? "Link copiado" : "Copiar o link"}
                    </button>
                  )}
                </div>
              </>
            ) : (
              status && (
                <>
                  {fail ? <span className="st-run" role="alert">{`Não deu certo: ${fail}.`}</span> : !ready && <span className="st-run">{c.intro}</span>}
                  <div className="st-provider-actions">
                    {!ready && (
                      <Button size="head" disabled={busy} onClick={() => void ai.connect(c.id)}>
                        {fail ? "Tentar de novo" : c.connect}
                      </Button>
                    )}
                    {c.id === "claude" && !ready && (
                      <button type="button" className="st-ghost" disabled={busy} onClick={() => void ai.connect("claude", "console")}>
                        Usar conta de API
                      </button>
                    )}
                    {c.switchHint && ready && (
                      <button type="button" className="st-ghost" disabled={busy} title={c.switchHint} onClick={() => void ai.connect(c.id, "switch")}>
                        Usar outra conta
                      </button>
                    )}
                    {c.id === "openrouter" && !pasting && (
                      <button type="button" className="st-ghost" onClick={() => setPasting(true)}>
                        {ready ? "Trocar a chave" : "Já tenho uma chave"}
                      </button>
                    )}
                  </div>
                </>
              )
            )}

            {c.id === "openrouter" && pasting && (
              <>
                <label className="st-select key">
                  <KeyRound />
                  <input type="password" autoComplete="off" spellCheck={false} autoFocus value={key} placeholder="sk-or-…" aria-label="Chave da API do OpenRouter" onChange={(e) => setKey(e.target.value)} />
                </label>
                <div className="st-provider-actions">
                  <Button
                    size="head"
                    disabled={!key.trim()}
                    onClick={() =>
                      void ai.saveKey(key.trim()).then(() => {
                        setKey("");
                        setPasting(false);
                      })
                    }
                  >
                    Salvar a chave
                  </Button>
                  <span className="st-vault">
                    <Lock />
                    vai para o cofre do Windows
                  </span>
                </div>
              </>
            )}

            <span className="spacer" />
            {ready && (
              <button type="button" className={isMain ? "st-principal on" : "st-principal"} aria-pressed={isMain} onClick={() => ai.setMain(c.id)}>
                {isMain ? <CircleDot /> : <Circle />}
                {isMain ? "IA principal" : "Usar como principal"}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

function ProviderHead({ icon: Icon, name, sub }: { icon: LucideIcon; name: string; sub: string }) {
  return (
    <div className="st-provider-head">
      <span className="st-logo">
        <Icon />
      </span>
      <div>
        <h2 className="st-h2">{name}</h2>
        <span className="st-provider-sub">{sub}</span>
      </div>
    </div>
  );
}

function Status({ tone, text }: { tone: "ok" | "warn" | "off"; text: string }) {
  const Icon = tone === "ok" ? CircleCheck : tone === "warn" ? TriangleAlert : CircleDashed;
  return (
    <div className={`st-status ${tone}`}>
      <Icon />
      {text}
    </div>
  );
}
