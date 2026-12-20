import { useEffect, useState } from "react";
import { loadProject, stageOrder } from "./projectDoc";

/** Até que etapa o projeto já chegou (0 Briefing, 1 Pesquisa, 2 Roteiro/Tópicos). */
export function useReached(projectId: string): number {
  const [reached, setReached] = useState(0);
  useEffect(() => {
    let alive = true;
    void loadProject(projectId).then((p) => {
      if (alive && p) setReached(stageOrder[p.stage] ?? 0);
    });
    return () => {
      alive = false;
    };
  }, [projectId]);
  return reached;
}
