import type { ReactNode } from "react";
import { brandOf } from "./brands";
import type { CardKind, Layout, MockId, PageId } from "./deck";
import { LibraryIcon } from "./icones";

/** Miniaturas da Biblioteca, nas cores da apresentação: o desenho de cada arrumação e de cada cartão. */
export type ReadyKind = Extract<CardKind, "frase" | "numero" | "comparacao" | "citacao" | "lista" | "passos" | "linha" | "mensagem" | "janela" | "celular" | "checkout" | "secao">;

export type Drawn = Layout | ReadyKind | Exclude<MockId, "grupo"> | "canais" | "grupos" | "sequencia";
/** Miniaturas em pé. */
const pages: Drawn[] = ["vendas", "captura", "obrigado", "webinar", "replay", "oferta", "produto", "carrinho", "membros"] satisfies PageId[];
export const isPage = (d: Drawn) => pages.includes(d);

const Box = ({ x, y, w, h, dark }: { x: number; y: number; w: number; h: number; dark?: boolean }) => <rect x={x} y={y} width={w} height={h} rx={3} fill={dark ? "var(--c-inv)" : "var(--c-card)"} stroke={dark ? "var(--c-line)" : "none"} strokeWidth={0.75} />;
/** Uma linha de texto. */
const Text = ({ x, y, w, h = 3, soft, on }: { x: number; y: number; w: number; h?: number; soft?: boolean; on?: boolean }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={on ? "var(--c-inv-ink)" : "var(--c-ink)"} opacity={soft ? 0.45 : 1} />;
const Wire = ({ d }: { d: string }) => <path d={d} fill="none" stroke="var(--c-line)" strokeWidth={1.5} />;
/** Cartão do capítulo: o do título só tem o nome, em letra grande. */
const Node = ({ x, y, title }: { x: number; y: number; title?: boolean }) => (
  <>
    <Box x={x} y={y} w={30} h={16} />
    <Text x={x + 5} y={y + 5} w={title ? 20 : 14} h={title ? 6 : 3} />
    {!title && <Text x={x + 5} y={y + 10} w={19} h={2} soft />}
  </>
);

/** Área tracejada de uma seção, com o nome. */
const Area = ({ x, y, w, h, soft }: { x: number; y: number; w: number; h: number; soft?: boolean }) => (
  <>
    <rect x={x} y={y} width={w} height={h} rx={5} fill="var(--c-accent)" fillOpacity={0.08} stroke="var(--c-accent)" strokeWidth={1} strokeDasharray="3.5 3" strokeOpacity={soft ? 0.6 : 1} />
    <rect x={x + 6} y={y + 5} width={22} height={2.5} rx={1.25} fill="var(--c-accent)" />
  </>
);

const Face = ({ x, y, r = 5 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} fill="var(--c-accent)" />;
const Soft = ({ x, y, w, h, r = 3 }: { x: number; y: number; w: number; h: number; r?: number }) => <rect x={x} y={y} width={w} height={h} rx={r} fill="var(--c-ink)" opacity={0.16} />;
const PlayMark = ({ x, y, k = 1, on }: { x: number; y: number; k?: number; on?: boolean }) => <path d={`M${x - 4 * k} ${y - 5 * k}L${x + 5 * k} ${y}L${x - 4 * k} ${y + 5 * k}Z`} fill={on ? "var(--c-on-accent)" : "var(--c-ink)"} />;

const PageBox = () => (<><Box x={4} y={2} w={62} h={88} /><path d="M4 12.5H66" stroke="var(--c-ink)" strokeWidth={0.75} opacity={0.25} />{["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={c} cx={10 + i * 5} cy={7.5} r={1.6} fill={c} />)}</>);
const PageStage = ({ badge, back }: { badge?: boolean; back?: boolean }) => (<><rect x={10} y={18} width={50} height={34} rx={3} fill="var(--c-inv)" /><circle cx={35} cy={35} r={7} fill="var(--c-accent)" />{back ? <path d="M32 33.5A3.4 3.4 0 1 1 32 37M31.6 30.8V33.8H34.6" fill="none" stroke="var(--c-on-accent)" strokeWidth={1.4} /> : <PlayMark x={35} y={35} k={0.6} on />}{badge && <rect x={13} y={21} width={15} height={5} rx={1.5} fill="#e5484d" />}<rect x={13} y={47} width={16} height={1.8} rx={0.9} fill="var(--c-accent)" /></>);
const Bars = ({ y, w, left }: { y: number; w: number[]; left?: boolean }) => <>{w.map((v, i) => <Text key={i} x={left ? 10 : 35 - v / 2} y={y + i * 6} w={v} soft />)}</>;
/** Ícones em fila, um cobrindo a ponta do outro. */
const Marks = ({ list }: { list: string[] }) => <>{list.map((name, i) => {
  const b = brandOf(name);
  const x = 65 + (i - (list.length - 1) / 2) * 23;
  return <g key={i} color={b?.on ?? "var(--c-ink)"}><circle cx={x} cy={35} r={14} fill={b?.css ?? "var(--c-card)"} stroke={b ? "var(--c-card)" : "var(--c-line)"} strokeWidth={1.5} /><svg x={x - 7} y={28} width={14} height={14}><LibraryIcon name={name} size={14} /></svg></g>;
}).reverse()}</>;

const drawings: Record<Drawn, ReactNode> = {
  mapa: (<><Wire d="M44 35C56 35 54 15 66 15M44 35H66M44 35C56 35 54 55 66 55" /><Node x={14} y={27} title /><Node x={66} y={7} /><Node x={66} y={27} /><Node x={66} y={47} /></>),
  centro: (<><Wire d="M55 35C40 35 46 18 34 18M55 35C40 35 46 52 34 52M75 35C90 35 84 18 96 18M75 35C90 35 84 52 96 52" /><Node x={4} y={10} /><Node x={4} y={44} /><Node x={96} y={10} /><Node x={96} y={44} /><Node x={50} y={27} title /></>),
  fluxo: (<><Wire d="M38 21H92M107 29V41M92 49H80" /><Node x={8} y={13} title /><Node x={50} y={13} /><Node x={92} y={13} /><Node x={92} y={41} /><Node x={50} y={41} /></>),
  zigue: (<><Wire d="M23 26C23 36 44 34 44 44M44 44C44 34 65 36 65 26M65 26C65 36 86 34 86 44M86 44C86 34 107 36 107 26" /><Node x={8} y={10} title /><Node x={29} y={44} /><Node x={50} y={10} /><Node x={71} y={44} /><Node x={92} y={10} /></>),
  secoes: (<><path d="M46 21H56M46 52H56M86 21H96" fill="none" stroke="var(--c-accent)" strokeWidth={1.25} strokeDasharray="2.5 2" /><path d="M65 33.5V38" fill="none" stroke="var(--c-accent)" strokeWidth={1.25} /><Area x={8} y={4} w={114} h={29} /><Area x={8} y={38} w={114} h={28} soft /><Node x={16} y={14} /><Node x={56} y={14} /><Node x={96} y={14} /><Node x={16} y={47} /><Node x={56} y={47} /></>),
  secao: (<><Area x={12} y={9} w={106} h={52} /><rect x={92} y={13} width={18} height={4} rx={2} fill="var(--c-loose)" /></>),
  janela: (<><Box x={14} y={8} w={102} h={54} /><path d="M14 20H116" stroke="var(--c-ink)" strokeWidth={0.75} opacity={0.25} />{["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={c} cx={21 + i * 6} cy={14} r={1.9} fill={c} />)}<rect x={42} y={11.5} width={60} height={5} rx={2.5} fill="var(--c-ink)" opacity={0.18} /><Text x={24} y={29} w={52} h={4} /><Text x={24} y={39} w={78} h={2.5} soft /><Text x={24} y={46} w={62} h={2.5} soft /></>),
  celular: (<><rect x={46} y={3} width={38} height={64} rx={7} fill="var(--c-card)" /><Text x={60} y={7} w={10} h={2} soft /><rect x={51} y={16} width={20} height={8} rx={4} fill="var(--c-ink)" opacity={0.2} /><rect x={57} y={28} width={22} height={8} rx={4} fill="var(--c-accent)" /><rect x={51} y={40} width={16} height={8} rx={4} fill="var(--c-ink)" opacity={0.2} /></>),
  checkout: (<><Box x={32} y={5} w={66} h={60} /><Text x={40} y={12} w={26} h={4} /><Text x={40} y={23} w={24} h={2.5} soft /><Text x={80} y={23} w={10} h={2.5} soft /><Text x={40} y={30} w={18} h={2.5} soft /><Text x={80} y={30} w={10} h={2.5} soft /><path d="M40 37H90" stroke="var(--c-ink)" strokeWidth={0.75} opacity={0.3} /><Text x={40} y={41} w={12} /><Text x={76} y={41} w={14} /><rect x={40} y={50} width={50} height={9} rx={3} fill="var(--c-accent)" /></>),
  notebook: (<><rect x={27} y={6} width={76} height={50} rx={5} fill="var(--c-inv)" stroke="var(--c-line)" strokeWidth={0.75} /><rect x={31} y={10} width={68} height={42} rx={2} fill="var(--c-card)" /><Text x={38} y={20} w={38} h={4} /><Text x={38} y={30} w={52} soft /><Text x={38} y={37} w={42} soft /><path d="M16 57H114L108 63H22Z" fill="var(--c-line)" /></>),
  bloqueio: (<><rect x={46} y={3} width={38} height={64} rx={7} fill="var(--c-card)" /><text x={65} y={22} fontSize={11} fontWeight={700} textAnchor="middle" fill="var(--c-ink)">23:07</text><Text x={57} y={26} w={16} h={2} soft /><Soft x={50} y={36} w={30} h={11} /><Soft x={50} y={50} w={30} h={11} /></>),
  ligacao: (<><rect x={46} y={3} width={38} height={64} rx={7} fill="var(--c-card)" /><Face x={65} y={19} r={7} /><Text x={55} y={31} w={20} /><Text x={59} y={37} w={12} h={2} soft /><circle cx={56} cy={54} r={5} fill="#e5484d" /><circle cx={74} cy={54} r={5} fill="#3fb868" /></>),
  terminal: (<><rect x={14} y={8} width={102} height={54} rx={4} fill="#16181a" stroke="var(--c-line)" strokeWidth={0.75} />{["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={c} cx={21 + i * 6} cy={15} r={1.9} fill={c} />)}<path d="M22 27L26 30L22 33" fill="none" stroke="#7ee2a0" strokeWidth={1.5} /><rect x={31} y={28.5} width={42} height={3} rx={1.5} fill="#e8eae6" /><rect x={22} y={39} width={62} height={3} rx={1.5} fill="#e8eae6" opacity={0.5} /><rect x={22} y={48} width={48} height={3} rx={1.5} fill="#e8eae6" opacity={0.5} /></>),
  assistente: (<><Box x={22} y={4} w={86} h={62} /><Face x={32} y={13} r={4} /><Text x={40} y={11.5} w={24} /><rect x={62} y={21} width={38} height={9} rx={4.5} fill="var(--c-accent)" /><Text x={30} y={36} w={60} soft /><Text x={30} y={42} w={48} soft /><Soft x={30} y={51} w={70} h={9} r={4.5} /></>),
  busca: (<><Box x={16} y={5} w={98} h={60} /><Soft x={23} y={11} w={84} h={11} r={5.5} /><circle cx={30} cy={16} r={2.4} fill="none" stroke="var(--c-ink)" strokeWidth={1.2} /><Text x={37} y={15} w={38} /><rect x={23} y={29} width={46} height={3.5} rx={1.75} fill="var(--c-accent-ink)" /><Text x={23} y={36} w={72} h={2.5} soft /><rect x={23} y={46} width={38} height={3.5} rx={1.75} fill="var(--c-accent-ink)" /><Text x={23} y={53} w={64} h={2.5} soft /></>),
  publicacao: (<><Box x={32} y={3} w={66} h={64} /><Face x={42} y={12} r={4.5} /><Text x={50} y={9} w={24} /><Text x={50} y={14} w={16} h={2} soft /><Text x={38} y={21} w={48} h={2.5} soft /><Soft x={38} y={28} w={54} h={27} />{[38, 54, 70].map((x) => <Text key={x} x={x} y={60} w={9} soft />)}</>),
  comentario: (<><Box x={14} y={14} w={102} h={42} /><Face x={26} y={27} r={6} /><Text x={38} y={22} w={30} /><Text x={72} y={22.5} w={12} h={2} soft /><Text x={38} y={31} w={66} soft /><Text x={38} y={38} w={48} soft /><Text x={38} y={47} w={10} h={2.5} soft /></>),
  player: (<><Box x={22} y={3} w={86} h={64} /><rect x={27} y={8} width={76} height={36} rx={3} fill="var(--c-inv)" /><circle cx={65} cy={26} r={9} fill="var(--c-accent)" /><PlayMark x={65} y={26} k={0.75} on /><Text x={27} y={49} w={58} h={4} /><Face x={31} y={60} r={3.5} /><Text x={38} y={58.5} w={26} h={2.5} soft /></>),
  podcast: (<><Box x={36} y={3} w={58} h={64} /><rect x={47} y={8} width={36} height={28} rx={4} fill="var(--c-accent)" />{[14, 27, 18, 36, 24, 32, 16].map((h, i) => <rect key={i} x={50 + i * 4.5} y={24 - h / 3} width={2.5} height={h / 1.5} rx={1.25} fill="var(--c-on-accent)" />)}<Text x={48} y={41} w={34} /><Soft x={44} y={49} w={42} h={2.5} r={1.25} /><rect x={44} y={49} width={16} height={2.5} rx={1.25} fill="var(--c-accent-ink)" /><PlayMark x={65} y={59} k={0.8} /></>),
  enquete: (<><Box x={20} y={6} w={90} h={58} /><Text x={28} y={13} w={52} h={4} />{[62, 38].map((w, i) => (<g key={w}><Soft x={28} y={24 + i * 17} w={74} h={13} /><rect x={28} y={24 + i * 17} width={w * 0.74} height={13} rx={3} fill="var(--c-accent)" opacity={0.55} /><Text x={33} y={29 + i * 17} w={18} /></g>))}</>),
  avaliacao: (<><Box x={20} y={10} w={90} h={50} />{[0, 1, 2, 3, 4].map((i) => <path key={i} transform={`translate(${33 + i * 12} 22)`} d="M0-5L1.5-1.6L5-1.5L2.3.8L3.2 4.4L0 2.4L-3.2 4.4L-2.3.8L-5-1.5L-1.5-1.6Z" fill="var(--c-accent)" />)}<Text x={28} y={33} w={72} soft /><Text x={28} y={39} w={50} soft /><Face x={32} y={51} r={4} /><Text x={40} y={49.5} w={24} /></>),
  email: (<><Box x={18} y={7} w={94} h={56} /><Face x={29} y={18} r={5} /><Text x={38} y={16.5} w={30} /><Text x={92} y={17} w={12} h={2} soft /><Text x={26} y={29} w={54} h={4} />{[39, 45, 51].map((y, i) => <Text key={y} x={26} y={y} w={[76, 70, 44][i]} h={2.5} soft />)}</>),
  agenda: (<><Box x={26} y={5} w={78} h={60} /><Text x={34} y={11} w={34} h={4} />{[22, 36, 50].map((y, i) => (<g key={y}><Text x={34} y={y + 3} w={10} h={2.5} soft /><rect x={50} y={y} width={46} height={10} rx={3} fill={i === 1 ? "var(--c-accent)" : "var(--c-ink)"} opacity={i === 1 ? 1 : 0.16} /></g>))}</>),
  painel: (<><Box x={16} y={5} w={98} h={60} /><Text x={24} y={11} w={28} h={4} />{["12", "48", "7", "93"].map((n, i) => (<g key={n}><Soft x={24 + (i % 2) * 42} y={20 + (i > 1 ? 21 : 0)} w={39} h={18} /><text x={29 + (i % 2) * 42} y={31 + (i > 1 ? 21 : 0)} fontSize={10} fontWeight={700} fill="var(--c-ink)">{n}</text><Text x={29 + (i % 2) * 42} y={34 + (i > 1 ? 21 : 0)} w={20} h={1.75} soft /></g>))}</>),
  manchete: (<><Box x={20} y={4} w={90} h={62} /><Text x={46} y={9} w={38} h={4} /><path d="M27 17H103M27 19.5H103" stroke="var(--c-ink)" strokeWidth={0.75} /><Text x={27} y={25} w={76} h={5} /><Text x={27} y={33} w={52} h={5} /><Soft x={27} y={43} w={34} h={18} r={2} />{[44, 50, 56].map((y) => <Text key={y} x={66} y={y} w={37} h={2.25} soft />)}</>),
  vendas: (<><PageBox /><PageStage /><rect x={10} y={56} width={50} height={9} rx={3} fill="var(--c-accent)" /><Bars y={71} w={[50, 42, 34]} /></>),
  captura: (<><PageBox /><rect x={27} y={21} width={16} height={16} rx={5} fill="var(--c-accent)" /><Bars y={42} w={[34, 44]} /><Soft x={10} y={53} w={50} h={8} /><Soft x={10} y={64} w={50} h={8} /><rect x={10} y={76} width={50} height={9} rx={3} fill="var(--c-accent)" /></>),
  obrigado: (<><PageBox /><circle cx={35} cy={45} r={11} fill="#3fb868" /><path d="M30 45L34 49L41 41" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" /><Bars y={64} w={[42, 28]} /></>),
  webinar: (<><PageBox /><PageStage badge /><Bars y={60} w={[50, 44, 36, 28]} /></>),
  replay: (<><PageBox /><PageStage back /><Bars y={60} w={[50, 44, 36, 28]} /></>),
  oferta: (<><PageBox /><PageStage /><rect x={10} y={56} width={50} height={9} rx={3} fill="var(--c-accent)" /><Bars y={71} w={[46]} /><text x={35} y={86} fontSize={9} fontWeight={700} textAnchor="middle" fill="var(--c-ink)">R$ 97</text></>),
  produto: (<><PageBox /><Soft x={10} y={21} w={50} h={30} /><path d="M29 33H41L42.5 45H27.5ZM32 33a3 3 0 0 1 6 0" fill="none" stroke="var(--c-ink)" strokeWidth={1.5} /><text x={10} y={62} fontSize={9} fontWeight={700} fill="var(--c-ink)">R$ 97</text><Bars y={67} w={[44]} left /><rect x={10} y={76} width={50} height={9} rx={3} fill="var(--c-accent)" /></>),
  carrinho: (<><PageBox />{[22, 39, 56].map((y) => <g key={y}><Soft x={10} y={y} w={12} h={12} /><Text x={26} y={y + 2} w={30} /><Text x={26} y={y + 8} w={16} h={2} soft /></g>)}<rect x={10} y={76} width={50} height={9} rx={3} fill="var(--c-accent)" /></>),
  membros: (<><PageBox /><rect x={10} y={21} width={50} height={17} rx={3} fill="var(--c-accent)" />{[43, 57, 71].map((y) => <g key={y}><Soft x={10} y={y} w={11} h={11} /><PlayMark x={15.5} y={y + 5.5} k={0.45} /><Text x={25} y={y + 4} w={30} /></g>)}</>),
  perfil: (<><Box x={24} y={4} w={82} h={62} /><Face x={38} y={17} r={7.5} /><Text x={50} y={13} w={32} h={4} /><Text x={50} y={20} w={20} h={2} soft />{[31, 57, 83].map((x) => <g key={x}><Text x={x} y={32} w={12} h={4} /><Text x={x} y={39} w={16} h={2} soft /></g>)}<rect x={31} y={49} width={68} height={10} rx={4} fill="var(--c-accent)" /></>),
  curto: (<><rect x={46} y={3} width={38} height={64} rx={6} fill="#16181a" stroke="var(--c-line)" strokeWidth={0.75} /><circle cx={63} cy={31} r={7} fill="var(--c-accent)" /><PlayMark x={63} y={31} k={0.6} on />{[28, 37, 46].map((y) => <circle key={y} cx={78} cy={y} r={2.3} fill="#f5f4f0" />)}<rect x={51} y={54} width={14} height={2.5} rx={1.25} fill="#f5f4f0" /><rect x={51} y={59} width={22} height={2} rx={1} fill="#f5f4f0" opacity={0.6} /></>),
  anuncio: (<><Box x={32} y={3} w={66} h={64} /><Face x={42} y={11} r={4.5} /><Text x={50} y={8} w={22} /><Text x={50} y={13} w={18} h={2} soft /><Soft x={38} y={20} w={54} h={29} /><path d="M60 32L70 28V41L60 37ZM62 37V42" fill="none" stroke="var(--c-ink)" strokeWidth={1.75} strokeLinejoin="round" /><Text x={38} y={57} w={22} /><rect x={68} y={53.5} width={24} height={9} rx={3} fill="var(--c-accent)" /></>),
  cupom: (<><path d="M14 18h38a4 4 0 0 0 8 0h56v34H60a4 4 0 0 0-8 0H14Z" fill="var(--c-card)" /><path d="M56 24V47" stroke="var(--c-ink)" strokeWidth={1} strokeDasharray="2.5 2.5" opacity={0.5} /><text x={33} y={39} fontSize={13} fontWeight={700} textAnchor="middle" fill="var(--c-ink)">20%</text><Soft x={66} y={25} w={42} h={11} /><Text x={66} y={42} w={30} h={2.5} soft /></>),
  app: (<><rect x={46} y={3} width={38} height={64} rx={7} fill="var(--c-card)" /><path d="M46 21V10a7 7 0 0 1 7-7h24a7 7 0 0 1 7 7V21Z" fill="var(--c-accent)" />{[26, 38, 50].flatMap((y) => [50, 60.5, 71].map((x) => <Soft key={`${x}${y}`} x={x} y={y} w={9} h={9} />))}</>),
  popup: (<><Box x={28} y={22} w={74} h={26} /><rect x={34} y={27} width={16} height={16} rx={4} fill="var(--c-accent)" /><path d="M38 32H46V39H38ZM38 34.5H46" fill="none" stroke="var(--c-on-accent)" strokeWidth={1.25} /><Text x={56} y={33} w={34} h={4} /></>),
  ingresso: (<><Box x={16} y={22} w={98} h={26} /><rect x={22} y={27} width={16} height={16} rx={4} fill="var(--c-accent)" /><path d="M25.5 32h9v2a1.2 1.2 0 0 0 0 2.4v2h-9v-2a1.2 1.2 0 0 0 0-2.4Z" fill="var(--c-on-accent)" /><Text x={44} y={33.5} w={26} /><text x={77} y={38.5} fontSize={10} fontWeight={700} fill="var(--c-ink)">R$ 97</text></>),
  bump: (<><rect x={24} y={20} width={82} height={30} rx={5} fill="var(--c-card)" stroke="var(--c-accent)" strokeWidth={1.5} strokeDasharray="4 3" /><rect x={31} y={28} width={14} height={14} rx={4} fill="var(--c-accent)" /><path d="M34.5 35L37.5 38L42 32" fill="none" stroke="var(--c-on-accent)" strokeWidth={2} /><Text x={52} y={27} w={26} h={2.5} soft /><text x={52} y={42} fontSize={10} fontWeight={700} fill="var(--c-ink)">R$ 47</text></>),
  canais: (<><Marks list={["marca:meta", "marca:googleads", "marca:tiktok"]} /></>),
  grupos: (<><Marks list={["marca:whatsapp", "marca:whatsapp", "marca:whatsapp"]} /></>),
  sequencia: (<><Marks list={["Mail", "Mail", "Mail", "Mail"]} /></>),
  frase: (<><Box x={14} y={16} w={102} h={38} dark /><Text x={24} y={26} w={80} h={6} on /><Text x={24} y={38} w={52} h={6} on /></>),
  numero: (<><Box x={26} y={9} w={78} h={52} /><text x={36} y={42} fontSize={30} fontWeight={700} fill="var(--c-ink)" fontFamily="var(--c-font, inherit)">48</text><Text x={36} y={49} w={44} soft /></>),
  comparacao: (<><Box x={12} y={10} w={51} h={50} /><Box x={67} y={10} w={51} h={50} dark /><Text x={19} y={18} w={20} soft /><Text x={19} y={29} w={34} /><Text x={19} y={38} w={28} /><Text x={74} y={18} w={20} on soft /><Text x={74} y={29} w={34} on /><Text x={74} y={38} w={28} on /></>),
  citacao: (<><Box x={16} y={9} w={98} h={52} /><path d="M26 27c0-6 3-9 8-10M38 27c0-6 3-9 8-10" stroke="var(--c-ink)" strokeWidth={3} strokeLinecap="round" fill="none" /><Text x={25} y={34} w={78} h={4} /><Text x={25} y={42} w={56} h={4} /><Text x={25} y={52} w={28} h={2.5} soft /></>),
  lista: (<><Box x={26} y={7} w={78} h={56} /><Text x={35} y={15} w={30} h={4} />{[27, 38, 49].map((y, i) => (<g key={y}><circle cx={37} cy={y + 1.5} r={2} fill="var(--c-ink)" /><Text x={44} y={y} w={[48, 38, 44][i]} soft /></g>))}</>),
  passos: (<><Box x={26} y={7} w={78} h={56} />{[15, 31, 47].map((y, i) => (<g key={y}><circle cx={39} cy={y + 4} r={5.5} fill="var(--c-inv)" /><text x={39} y={y + 6.5} fontSize={7} fontWeight={700} textAnchor="middle" fill="var(--c-inv-ink)">{i + 1}</text><Text x={50} y={y} w={[36, 30, 40][i]} /><Text x={50} y={y + 6} w={[44, 40, 34][i]} h={2} soft /></g>))}</>),
  linha: (<><Box x={8} y={12} w={114} h={46} /><path d="M18 27H112" stroke="var(--c-ink)" strokeWidth={1.5} opacity={0.4} />{[18, 50, 82].map((x) => (<g key={x}><circle cx={x + 4} cy={27} r={4} fill="var(--c-ink)" /><Text x={x} y={37} w={20} /><Text x={x} y={44} w={26} h={2} soft /></g>))}</>),
  mensagem: (<><Box x={14} y={14} w={102} h={42} /><rect x={22} y={22} width={14} height={14} rx={4} fill="var(--c-inv)" /><Text x={42} y={23} w={32} /><Text x={98} y={23} w={10} h={2.5} soft /><Text x={42} y={32} w={62} soft /><Text x={42} y={40} w={46} soft /></>),
};

export function Sketch({ of }: { of: Drawn }) {
  return <svg className="pv-lib-art" viewBox={isPage(of) ? "0 0 70 92" : "0 0 130 70"} aria-hidden="true">{drawings[of]}</svg>;
}
