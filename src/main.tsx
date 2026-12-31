import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/components.css";
import "./styles/discover.css";
import "./styles/projects.css";
import { App } from "./App";

/* ?janela=apresentacao: as telas de exemplo do pen, só para revisar. A apresentação de verdade abre dentro do App. */
const PresentationWindow = lazy(() => import("./features/presentation/PresentationWindow"));
const isPresentation = new URLSearchParams(location.search).get("janela") === "apresentacao";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isPresentation ? (
      <Suspense fallback={null}>
        <PresentationWindow />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
