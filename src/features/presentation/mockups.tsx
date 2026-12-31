import type { ReactNode } from "react";
import {
  AppWindow, ArrowUp, Bot, Briefcase, Check, Heart, Laptop, Magnet, Megaphone, MessageCircle, Phone, PhoneOff, Play, RotateCcw, Search, Share2, ShoppingBag, ShoppingCart, SkipBack, SkipForward, Star, ThumbsUp, Ticket,
  type LucideIcon,
} from "lucide-react";
import { brandIcon, brandOf, brandVars, type BrandId } from "./brands";
import { LibraryIcon } from "./icones";
import type { Drawn } from "./Sketch";
import { plain, type Theme } from "./Themed";
import { Media, T } from "./cardParts";
import { groupSpan, type Card, type MockId } from "./deck";

/**
 * Mockups do cartão `tela`. Mockup novo = id e largura em `MockId` e `mockWidths` (deck.ts), uma entrada em
 * `mocks`, o desenho em `Mockup`, o estilo no live.css e a miniatura no Sketch.tsx.
 */
type Start = Omit<Card, "id" | "kind" | "mock">;
export const mocks: Record<MockId, { title: string; make: () => Start }> = {
  notebook: { title: "Notebook", make: () => ({ text: "O que aparece na tela" }) },
  bloqueio: { title: "Tela de bloqueio", make: () => ({ value: "23:07", label: "quinta-feira", items: [{ a: "Trabalho", b: "Você viu minha mensagem?" }] }) },
  ligacao: { title: "Ligação recebida", make: () => ({ who: "Quem liga", label: "chamando…" }) },
  terminal: { title: "Código ou terminal", make: () => ({ head: "terminal", items: [{ a: "$ um comando" }, { a: "a resposta" }] }) },
  assistente: { title: "Conversa com IA", make: () => ({ head: "Assistente", items: [{ a: "A pergunta", b: "eu" }, { a: "A resposta" }] }) },
  busca: { title: "Resultado de busca", make: () => ({ head: "o que a pessoa procurou", items: [{ a: "Primeiro resultado", b: "o que ele diz" }, { a: "Segundo resultado", b: "o que ele diz" }] }) },
  publicacao: { title: "Publicação", make: () => ({ who: "Nome", label: "@perfil", text: "O que foi publicado", items: [{ a: "0" }, { a: "0" }, { a: "0" }] }) },
  comentario: { title: "Comentário", make: () => ({ who: "Quem comentou", label: "agora", text: "O comentário", value: "0" }) },
  player: { title: "Página de vídeo", make: () => ({ head: "O título do vídeo", who: "Canal", label: "0 visualizações", value: "0:00" }) },
  enquete: { title: "Enquete", make: () => ({ head: "A pergunta", items: [{ a: "Sim", b: "50%" }, { a: "Não", b: "50%" }], label: "0 votos" }) },
  avaliacao: { title: "Avaliação", make: () => ({ who: "Quem avaliou", label: "hoje", value: "5", text: "O que a pessoa achou" }) },
  podcast: { title: "Podcast ou música", make: () => ({ head: "Nome do episódio", who: "Nome do programa", label: "12:00", value: "48:00" }) },
  email: { title: "E-mail", make: () => ({ who: "Quem mandou", label: "22:14", head: "O assunto", text: "O que o e-mail diz" }) },
  agenda: { title: "Agenda", make: () => ({ head: "Quinta-feira", items: [{ a: "09:00", b: "Primeiro compromisso" }, { a: "14:00", b: "Segundo compromisso" }] }) },
  painel: { title: "Painel de números", make: () => ({ head: "Painel", items: [{ a: "o que mede", b: "0" }, { a: "o que mede", b: "0" }, { a: "o que mede", b: "0" }, { a: "o que mede", b: "0" }] }) },
  vendas: { title: "Página de vendas", make: () => ({ head: "Página de vendas", value: "Saiba mais" }) },
  captura: { title: "Página de captura", make: () => ({ head: "Página de captura", value: "Quero participar" }) },
  obrigado: { title: "Página de obrigado", make: () => ({ head: "Página de obrigado" }) },
  webinar: { title: "Página de webinar", make: () => ({ head: "Página de webinar", label: "AO VIVO" }) },
  replay: { title: "Replay do webinar", make: () => ({ head: "Replay do webinar", label: "REPLAY" }) },
  oferta: { title: "Oferta única", make: () => ({ head: "Oferta única", value: "Quero também", label: "R$ 0,00" }) },
  produto: { title: "Página de produto", make: () => ({ head: "Página de produto", value: "Comprar", label: "R$ 0,00" }) },
  carrinho: { title: "Carrinho", make: () => ({ head: "Carrinho", items: [{ a: "Produto", b: "0,00" }, { a: "Produto", b: "0,00" }], value: "Finalizar" }) },
  membros: { title: "Área de membros", make: () => ({ head: "Área de membros", items: [{ a: "Módulo 1" }, { a: "Módulo 2" }, { a: "Módulo 3" }] }) },
  perfil: { title: "Perfil", make: () => ({ who: "Nome", label: "@perfil", text: "O que a pessoa faz", value: "Seguir", items: [{ a: "0", b: "publicações" }, { a: "0", b: "seguidores" }, { a: "0", b: "seguindo" }] }) },
  curto: { title: "Vídeo curto", make: () => ({ who: "@perfil", text: "A legenda do vídeo", items: [{ a: "0" }, { a: "0" }, { a: "0" }] }) },
  anuncio: { title: "Anúncio", make: () => ({ who: "Marca", label: "Patrocinado", text: "O texto do anúncio", head: "A promessa", value: "Saiba mais" }) },
  cupom: { title: "Cupom", make: () => ({ value: "20%", head: "de desconto", label: "CUPOM20", text: "Válido até domingo" }) },
  app: { title: "Aplicativo", make: () => ({ head: "Aplicativo" }) },
  popup: { title: "Popup", make: () => ({ head: "Popup" }) },
  ingresso: { title: "Ingresso", make: () => ({ head: "Ingresso", value: "R$ 0,00" }) },
  bump: { title: "Order bump", make: () => ({ head: "Order bump", value: "R$ 0,00" }) },
  grupo: { title: "Grupo de ícones", make: () => ({}) },
  manchete: { title: "Manchete de jornal", make: () => ({ who: "Nome do jornal", label: "data", head: "A manchete", text: "O começo da notícia" }) },
};
const mails = Array.from({ length: 4 }, () => ({ a: "Mail" }));
const groupOf = (text: string, icons: string[]) => () => ({ mock: "grupo" as const, text, items: icons.map((x) => ({ a: x })) });
/** Os três primeiros mockups têm tipo próprio de cartão; os outros são do tipo `tela`. */
type Ready = { of: Drawn; title: string; make: () => Omit<Card, "id"> };
const screen = (id: Exclude<MockId, "grupo">): Ready => ({ of: id, title: mocks[id].title, make: () => ({ kind: "tela", mock: id, ...mocks[id].make() }) });
const own: Record<"janela" | "celular" | "checkout" | "canais" | "grupos" | "sequencia", Ready> = {
  janela: { of: "janela", title: "Janela de site ou app", make: () => ({ kind: "janela", head: "site.com", text: "O que aparece na tela" }) },
  celular: { of: "celular", title: "Conversa no celular", make: () => ({ kind: "celular", who: "Contato", items: [{ a: "A primeira mensagem" }, { a: "A resposta", b: "eu" }] }) },
  checkout: { of: "checkout", title: "Checkout", make: () => ({ kind: "checkout", head: "Sua compra", items: [{ a: "Produto", b: "0,00" }], label: "Total", value: "0,00", text: "Pagar" }) },
  canais: { of: "canais", title: "Canais de tráfego", make: () => ({ kind: "tela", ...groupOf("Canais", ["meta", "googleads", "tiktok"].map((x) => brandIcon(x as BrandId)))() }) },
  grupos: { of: "grupos", title: "Grupos", make: () => ({ kind: "tela", ...groupOf("Grupos", Array(3).fill(brandIcon("whatsapp")))() }) },
  sequencia: { of: "sequencia", title: "Sequência de e-mails", make: () => ({ kind: "tela", mock: "grupo", text: "Sequência de e-mails", items: mails }) },
};
const theme = (title: string, icon: LucideIcon, list: (Exclude<MockId, "grupo"> | Ready)[]): Theme<Ready & { find: string }> => ({
  title, icon, items: list.map((x) => (typeof x === "string" ? screen(x) : x)).map((x) => ({ ...x, find: plain(`${x.title} ${title}`) })),
});
export const mockThemes = [
  theme("Páginas", AppWindow, ["vendas", "captura", "obrigado", "webinar", "replay", "oferta", "produto", "carrinho", "membros"]),
  theme("Redes sociais", Share2, ["publicacao", "perfil", "curto", "comentario", "enquete"]),
  theme("Marketing", Megaphone, ["anuncio", own.canais, own.grupos, own.sequencia, "email", "popup", "painel"]),
  theme("Vendas", ShoppingCart, [own.checkout, "bump", "ingresso", "cupom", "avaliacao"]),
  theme("Conversas", MessageCircle, [own.celular, "bloqueio", "ligacao", "assistente"]),
  theme("Vídeo e áudio", Play, ["player", "podcast"]),
  theme("Aparelhos e telas", Laptop, [own.janela, "notebook", "app", "terminal", "busca"]),
  theme("Trabalho e notícia", Briefcase, ["agenda", "manchete"]),
];

/** "12:30" ou "1:02:30" → segundos. */
const seconds = (t = "") => t.split(":").reduce((n, x) => n * 60 + (parseInt(x, 10) || 0), 0);
const part = (n: number) => `${Math.min(100, Math.max(0, n || 0))}%`;

export function Mockup({ card: c, on, onChange, picture }: { card: Card; on: boolean; onChange: (patch: Partial<Card>) => void; picture: ReactNode }) {
  const items = c.items ?? [];
  const t = (key: "head" | "text" | "who" | "label" | "value", className: string, hint: string) => <T className={className} v={c[key]} on={on} set={(v) => onChange({ [key]: v || undefined })} hint={hint} />;
  /** Um lado de um item; a linha que fica sem nada sai. */
  const cell = (i: number, side: "a" | "b", className: string, hint?: string) => (
    <T className={className} v={items[i]?.[side]} on={on} hint={hint}
      set={(v) => onChange({ items: items.map((x, k) => (k === i ? { ...x, [side]: v } : x)).filter((x) => x.a || (x.b && x.b !== "eu")) })} />
  );
  const add = (label: string, item: { a: string; b?: string }) => on && <button type="button" className="pv-add" onClick={() => onChange({ items: [...items, item] })}>+ {label}</button>;
  const face = <span className="face" aria-hidden="true">{(c.who ?? "").trim().charAt(0).toUpperCase()}</span>;
  const lights = <span className="lights"><i /><i /><i /></span>;
  const image = c.media && <Media id={c.media} kind="image" />;
  const box = (children: ReactNode, more = "") => <div className={`ap-node pv-mock m-${c.mock} ${more}`}>{children}</div>;
  /** Texto da página; sem ele, as linhas de um rascunho. */
  const copy = (...widths: number[]) => (on || c.text ? t("text", "p copy", "texto da página") : <span className="bars" aria-hidden="true">{widths.map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}</span>);
  const stage = (mark: ReactNode, live?: boolean) => <div className="stage">{image || <span className="play">{mark}</span>}{live && t("label", "badge", "aviso")}{!image && <i className="seek" />}</div>;
  const page = (children: ReactNode) => box(<><div className="chrome">{lights}</div><div className="in">{t("head", "title", "nome da página")}{children}</div></>, "page");
  const chip = (mark: ReactNode) => box(<><span className="tile">{mark}</span><span className="what">{t("head", "strong", "nome")}{t("value", "worth", "valor")}</span></>, "chip");

  switch (c.mock) {
    case "notebook":
      return box(<><div className="lid">{image || <div className="screen">{t("text", "p", "o que aparece na tela")}</div>}</div>{picture}<span className="base" /></>);
    case "bloqueio":
      return box(
        <>
          <span className="ear" />
          {t("value", "hour", "hora")}
          {t("label", "day", "dia")}
          {items.map((_, i) => <div key={i} className="note">{cell(i, "a", "strong", "de quem")}{cell(i, "b", "p", "o aviso")}</div>)}
          {add("aviso", { a: "Aplicativo", b: "O aviso" })}
        </>,
      );
    case "ligacao":
      return box(
        <>
          <span className="ear" />
          {face}
          {t("who", "name", "quem liga")}
          {t("label", "soft", "chamando")}
          <div className="calls"><span className="no"><PhoneOff size={24} /></span><span className="yes"><Phone size={24} /></span></div>
        </>,
      );
    case "terminal":
      return box(
        <>
          <div className="chrome">{lights}{t("head", "soft", "nome da janela")}</div>
          <div className="code">{items.map((_, i) => <div key={i}>{cell(i, "a", "p", "linha")}</div>)}{add("linha", { a: "nova linha" })}</div>
        </>,
      );
    case "assistente":
      return box(
        <>
          <div className="by"><span className="face"><Bot size={18} /></span>{t("head", "strong", "nome da IA")}</div>
          {items.map((x, i) => <div key={i} className={x.b ? "said mine" : "said"}>{cell(i, "a", "p")}</div>)}
          {add(items.at(-1)?.b ? "resposta" : "pergunta", items.at(-1)?.b ? { a: "A resposta" } : { a: "A pergunta", b: "eu" })}
          <div className="ask" aria-hidden="true"><ArrowUp size={16} /></div>
        </>,
      );
    case "busca":
      return box(
        <>
          <div className="asked"><Search size={18} />{t("head", "p", "o que a pessoa procurou")}</div>
          {items.map((_, i) => <div key={i} className="hit">{cell(i, "a", "link", "resultado")}{cell(i, "b", "p", "o que ele diz")}</div>)}
          {add("resultado", { a: "Outro resultado", b: "o que ele diz" })}
        </>,
      );
    case "publicacao":
      return box(
        <>
          <div className="by">{face}<span>{t("who", "strong", "nome")}{t("label", "soft", "@perfil")}</span></div>
          {t("text", "p", "o que foi publicado")}
          {image}
          {picture}
          <div className="counts">{[Heart, MessageCircle, Share2].map((Mark, i) => <span key={i}><Mark size={17} />{count(i)}</span>)}</div>
        </>,
      );
    case "comentario":
      return box(
        <div className="talk">
          {face}
          <span>
            <span className="top">{t("who", "strong", "quem comentou")}{t("label", "soft", "quando")}</span>
            {t("text", "p", "o comentário")}
            <span className="counts"><span><ThumbsUp size={16} />{t("value", "n", "0")}</span></span>
          </span>
        </div>,
      );
    case "player":
      return box(
        <>
          <div className="stage">{image || <span className="play"><Play size={28} fill="currentColor" /></span>}{t("value", "time", "0:00")}</div>
          {picture}
          {t("head", "name", "título do vídeo")}
          <div className="by">{face}<span>{t("who", "strong", "canal")}{t("label", "soft", "visualizações")}</span></div>
        </>,
      );
    case "enquete":
      return box(
        <>
          {t("head", "name", "a pergunta")}
          {items.map((x, i) => <div key={i} className="vote"><i style={{ width: part(parseFloat((x.b ?? "").replace(",", "."))) }} />{cell(i, "a", "p", "opção")}{cell(i, "b", "strong", "%")}</div>)}
          {add("opção", { a: "Outra opção", b: "0%" })}
          {t("label", "soft", "votos")}
        </>,
      );
    case "avaliacao": {
      const stars = Math.round(parseFloat((c.value ?? "").replace(",", ".")) || 0);
      const star = (n: number) => <Star size={22} fill={n <= stars ? "currentColor" : "none"} />;
      return box(
        <>
          <div className="stars" role="img" aria-label={`${stars} de 5`}>
            {[1, 2, 3, 4, 5].map((n) => (on ? <button key={n} type="button" title={`${n} de 5`} aria-label={`${n} de 5`} onClick={() => onChange({ value: String(n) })}>{star(n)}</button> : <span key={n}>{star(n)}</span>))}
          </div>
          {t("text", "p", "o que a pessoa achou")}
          <div className="by">{face}<span>{t("who", "strong", "quem avaliou")}{t("label", "soft", "quando")}</span></div>
        </>,
      );
    }
    case "podcast":
      return box(
        <>
          {image || <div className="cover" aria-hidden="true">{[0.4, 0.75, 0.5, 1, 0.65, 0.9, 0.45].map((h, i) => <i key={i} style={{ height: `${h * 100}%` }} />)}</div>}
          {picture}
          {t("head", "name", "nome do episódio")}
          {t("who", "soft", "nome do programa")}
          <div className="bar"><i style={{ width: part((seconds(c.label) / seconds(c.value)) * 100) }} /></div>
          <div className="times">{t("label", "soft", "0:00")}{t("value", "soft", "0:00")}</div>
          <div className="keys" aria-hidden="true"><SkipBack size={22} fill="currentColor" /><span className="play"><Play size={24} fill="currentColor" /></span><SkipForward size={22} fill="currentColor" /></div>
        </>,
      );
    case "email":
      return box(
        <>
          <div className="by">{face}{t("who", "strong", "quem mandou")}<span className="when">{t("label", "soft", "hora")}</span></div>
          {t("head", "name", "o assunto")}
          {t("text", "p", "o que o e-mail diz")}
        </>,
      );
    case "agenda":
      return box(
        <>
          {t("head", "name", "o dia")}
          {items.map((_, i) => <div key={i} className="slot">{cell(i, "a", "when", "hora")}<div className="event">{cell(i, "b", "p", "compromisso")}</div></div>)}
          {add("compromisso", { a: "18:00", b: "Outro compromisso" })}
        </>,
      );
    case "painel":
      return box(
        <>
          {t("head", "name", "nome do painel")}
          <div className="tiles">{items.map((_, i) => <div key={i}>{cell(i, "b", "big", "0")}{cell(i, "a", "p", "o que mede")}</div>)}</div>
          {add("número", { a: "o que mede", b: "0" })}
        </>,
      );
    case "vendas":
      return page(<>{stage(<Play size={20} fill="currentColor" />)}{picture}{t("value", "go", "botão")}{copy(100, 88, 74)}</>);
    case "captura":
      return page(<>{image || <span className="tile big"><Magnet size={26} /></span>}{picture}{copy(72, 92)}<i className="input" /><i className="input" />{t("value", "go", "botão")}</>);
    case "obrigado":
      return page(<div className="mid"><span className="done"><Check size={34} strokeWidth={3} /></span>{copy(86, 60)}</div>);
    case "webinar":
      return page(<>{stage(<Play size={20} fill="currentColor" />, true)}{picture}{copy(100, 90, 78)}</>);
    case "replay":
      return page(<>{stage(<RotateCcw size={20} strokeWidth={2.5} />, true)}{picture}{copy(100, 90, 78)}</>);
    case "oferta":
      return page(<>{stage(<Play size={20} fill="currentColor" />)}{picture}{t("value", "go", "botão")}{copy(100, 88, 74)}{t("label", "worth", "preço")}</>);
    case "produto":
      return page(<>{image || <span className="photo"><ShoppingBag size={40} strokeWidth={1.5} /></span>}{picture}{t("label", "worth", "preço")}{copy(100, 82)}{t("value", "go", "botão")}</>);
    case "carrinho":
      return page(<>{items.map((_, i) => <div key={i} className="item"><i className="pic" /><span>{cell(i, "a", "p", "produto")}{cell(i, "b", "strong", "0,00")}</span></div>)}{add("produto", { a: "Produto", b: "0,00" })}{t("value", "go last", "botão")}</>);
    case "membros":
      return page(<>{image || <i className="banner" />}{picture}{items.map((_, i) => <div key={i} className="item"><span className="pic"><Play size={12} fill="currentColor" /></span>{cell(i, "a", "p", "módulo")}</div>)}{add("módulo", { a: `Módulo ${items.length + 1}` })}</>);
    case "perfil":
      return box(
        <>
          <div className="by">{face}<span>{t("who", "name", "nome")}{t("label", "soft", "@perfil")}</span></div>
          {t("text", "p", "o que a pessoa faz")}
          <div className="stats">{items.map((_, i) => <div key={i}>{cell(i, "a", "big", "0")}{cell(i, "b", "soft", "o que conta")}</div>)}</div>
          {t("value", "go", "botão")}
          {image}
          {picture}
        </>,
      );
    case "curto":
      return box(
        <>
          {image || <span className="play"><Play size={26} fill="currentColor" /></span>}
          <div className="side">{[Heart, MessageCircle, Share2].map((Mark, i) => <span key={i}><Mark size={24} />{count(i)}</span>)}</div>
          <div className="foot">{t("who", "strong", "@perfil")}{t("text", "p", "a legenda")}{picture}</div>
        </>,
      );
    case "anuncio":
      return box(
        <>
          <div className="by">{face}<span>{t("who", "strong", "a marca")}{t("label", "soft", "Patrocinado")}</span></div>
          {t("text", "p", "o texto do anúncio")}
          {image || <span className="photo"><Megaphone size={44} strokeWidth={1.5} /></span>}
          {picture}
          <div className="act">{t("head", "strong", "a promessa")}{t("value", "go", "botão")}</div>
        </>,
      );
    case "cupom":
      return box(<><span className="cut">{t("value", "big", "0%")}{t("head", "strong", "de desconto")}</span><span className="rest">{t("label", "code", "CÓDIGO")}{t("text", "soft", "validade")}</span></>);
    case "app":
      return box(<><div className="hero"><span className="ear" />{image || <i />}</div>{t("head", "title", "nome do aplicativo")}{picture}<div className="icons" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div><div className="dots" aria-hidden="true"><i /><i /><i /></div></>);
    case "popup":
      return chip(<AppWindow size={20} />);
    case "ingresso":
      return chip(<Ticket size={20} />);
    case "bump":
      return chip(<Check size={20} strokeWidth={3} />);
    case "grupo": {
      const span = groupSpan(c);
      return (
        <div className="pv-mock m-grupo">
          <div className="ring">{items.map((x, i) => <span key={i} className={brandOf(x.a) ? "one brand" : "one"} style={{ zIndex: items.length - i, width: `${100 / span}%`, marginLeft: i ? `${-24 / span}%` : undefined, ...brandVars(x.a) }}><LibraryIcon name={x.a} size="46%" /></span>)}</div>
          {t("text", "pv-under", "nome")}
        </div>
      );
    }
    case "manchete":
      return box(
        <>
          <div className="paper">{t("who", "strong", "nome do jornal")}{t("label", "soft", "data")}</div>
          {t("head", "name", "a manchete")}
          {image}
          {picture}
          {t("text", "p", "o começo da notícia")}
        </>,
      );
  }
  return null;

  /** Curtidas, comentários e envios têm lugar certo: apagar um não tira os outros da fila. */
  function count(i: number) {
    return <T className="n" v={items[i]?.a} on={on} hint="0" set={(v) => onChange({ items: [0, 1, 2].map((k) => (k === i ? { a: v } : (items[k] ?? { a: "" }))) })} />;
  }
}
