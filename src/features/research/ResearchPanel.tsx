import { CircleCheck, CircleDashed, Loader, RectangleHorizontal, type LucideIcon } from "lucide-react";
import type { OpenProject, ProjectKind } from "../../app/route";

const kindLabel: Record<ProjectKind, string> = { long: "Long-form", short: "Short", guia: "Guia" };

type Step = { name: string; detail: string; done: boolean; current?: boolean; onClick?: () => void };

type Props = {
  project: OpenProject;
  researchDetail: string;
  researchDone: boolean;
  onBriefing: () => void;
  /** Só existe quando o projeto já chegou à etapa seguinte. */
  onNext?: () => void;
};

/** Pen: "Painel do projeto" das telas da Pesquisa (UK2GR). */
export function ResearchPanel({ project, researchDetail, researchDone, onBriefing, onNext }: Props) {
  const guide = project.kind === "guia";
  const steps: Step[] = [
    { name: "Briefing", detail: `revisado · ${kindLabel[project.kind]} · modo falado`, done: true, onClick: onBriefing },
    { name: "Pesquisa", detail: researchDetail, done: researchDone, current: true },
    { name: guide ? "Tópicos" : "Roteiro", detail: "aguardando a pesquisa", done: false, onClick: onNext },
  ];

  return (
    <>
      <section className="rs-project">
        <h2 className="rs-project-title">{project.title}</h2>
        <span className="rs-project-meta">
          <RectangleHorizontal />
          {kindLabel[project.kind]}  ·  {guide ? "duração nos Tópicos" : "duração no Roteiro"}
        </span>
        <span className="rs-project-status">
          <CircleDashed />
          Em andamento
        </span>
      </section>

      <section className="rs-steps" aria-label="Até aqui">
        <div className="rs-steps-head">Até aqui</div>
        {steps.map((s) => {
          const Icon: LucideIcon = s.done ? CircleCheck : s.current ? Loader : CircleDashed;
          const tone = s.done ? "done" : s.current ? "current" : "todo";
          const body = (
            <>
              <Icon className={`rs-step-icon ${tone}`} />
              <span className="rs-step-text">
                <span className="rs-step-name">{s.name}</span>
                <span className="rs-step-detail">{s.detail}</span>
              </span>
            </>
          );
          return s.onClick ? (
            <button key={s.name} type="button" className="rs-step" onClick={s.onClick}>
              {body}
            </button>
          ) : (
            <div key={s.name} className="rs-step" aria-current={s.current ? "step" : undefined}>
              {body}
            </div>
          );
        })}
      </section>
    </>
  );
}
