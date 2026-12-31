import type { ReactNode } from "react";
import type { CardKind, Layout } from "./deck";

/** Miniaturas da Biblioteca, nas cores da apresentação: o desenho de cada arrumação e de cada cartão. */
export type ReadyKind = Extract<CardKind, "frase" | "numero" | "comparacao" | "citacao" | "lista" | "passos" | "linha" | "mensagem" | "janela" | "celular" | "checkout" | "secao">;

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

const drawings: Record<Layout | ReadyKind, ReactNode> = {
  mapa: (<><Wire d="M44 35C56 35 54 15 66 15M44 35H66M44 35C56 35 54 55 66 55" /><Node x={14} y={27} title /><Node x={66} y={7} /><Node x={66} y={27} /><Node x={66} y={47} /></>),
  centro: (<><Wire d="M55 35C40 35 46 18 34 18M55 35C40 35 46 52 34 52M75 35C90 35 84 18 96 18M75 35C90 35 84 52 96 52" /><Node x={4} y={10} /><Node x={4} y={44} /><Node x={96} y={10} /><Node x={96} y={44} /><Node x={50} y={27} title /></>),
  fluxo: (<><Wire d="M38 21H92M107 29V41M92 49H80" /><Node x={8} y={13} title /><Node x={50} y={13} /><Node x={92} y={13} /><Node x={92} y={41} /><Node x={50} y={41} /></>),
  zigue: (<><Wire d="M23 26C23 36 44 34 44 44M44 44C44 34 65 36 65 26M65 26C65 36 86 34 86 44M86 44C86 34 107 36 107 26" /><Node x={8} y={10} title /><Node x={29} y={44} /><Node x={50} y={10} /><Node x={71} y={44} /><Node x={92} y={10} /></>),
  secoes: (<><path d="M46 21H56M46 52H56M86 21H96" fill="none" stroke="var(--c-accent)" strokeWidth={1.25} strokeDasharray="2.5 2" /><path d="M65 33.5V38" fill="none" stroke="var(--c-accent)" strokeWidth={1.25} /><Area x={8} y={4} w={114} h={29} /><Area x={8} y={38} w={114} h={28} soft /><Node x={16} y={14} /><Node x={56} y={14} /><Node x={96} y={14} /><Node x={16} y={47} /><Node x={56} y={47} /></>),
  secao: (<><Area x={12} y={9} w={106} h={52} /><rect x={92} y={13} width={18} height={4} rx={2} fill="var(--c-loose)" /></>),
  janela: (<><Box x={14} y={8} w={102} h={54} /><path d="M14 20H116" stroke="var(--c-ink)" strokeWidth={0.75} opacity={0.25} />{["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={c} cx={21 + i * 6} cy={14} r={1.9} fill={c} />)}<rect x={42} y={11.5} width={60} height={5} rx={2.5} fill="var(--c-ink)" opacity={0.18} /><Text x={24} y={29} w={52} h={4} /><Text x={24} y={39} w={78} h={2.5} soft /><Text x={24} y={46} w={62} h={2.5} soft /></>),
  celular: (<><rect x={46} y={3} width={38} height={64} rx={7} fill="var(--c-card)" /><Text x={60} y={7} w={10} h={2} soft /><rect x={51} y={16} width={20} height={8} rx={4} fill="var(--c-ink)" opacity={0.2} /><rect x={57} y={28} width={22} height={8} rx={4} fill="var(--c-accent)" /><rect x={51} y={40} width={16} height={8} rx={4} fill="var(--c-ink)" opacity={0.2} /></>),
  checkout: (<><Box x={32} y={5} w={66} h={60} /><Text x={40} y={12} w={26} h={4} /><Text x={40} y={23} w={24} h={2.5} soft /><Text x={80} y={23} w={10} h={2.5} soft /><Text x={40} y={30} w={18} h={2.5} soft /><Text x={80} y={30} w={10} h={2.5} soft /><path d="M40 37H90" stroke="var(--c-ink)" strokeWidth={0.75} opacity={0.3} /><Text x={40} y={41} w={12} /><Text x={76} y={41} w={14} /><rect x={40} y={50} width={50} height={9} rx={3} fill="var(--c-accent)" /></>),
  frase: (<><Box x={14} y={16} w={102} h={38} dark /><Text x={24} y={26} w={80} h={6} on /><Text x={24} y={38} w={52} h={6} on /></>),
  numero: (<><Box x={26} y={9} w={78} h={52} /><text x={36} y={42} fontSize={30} fontWeight={700} fill="var(--c-ink)" fontFamily="var(--c-font, inherit)">48</text><Text x={36} y={49} w={44} soft /></>),
  comparacao: (<><Box x={12} y={10} w={51} h={50} /><Box x={67} y={10} w={51} h={50} dark /><Text x={19} y={18} w={20} soft /><Text x={19} y={29} w={34} /><Text x={19} y={38} w={28} /><Text x={74} y={18} w={20} on soft /><Text x={74} y={29} w={34} on /><Text x={74} y={38} w={28} on /></>),
  citacao: (<><Box x={16} y={9} w={98} h={52} /><path d="M26 27c0-6 3-9 8-10M38 27c0-6 3-9 8-10" stroke="var(--c-ink)" strokeWidth={3} strokeLinecap="round" fill="none" /><Text x={25} y={34} w={78} h={4} /><Text x={25} y={42} w={56} h={4} /><Text x={25} y={52} w={28} h={2.5} soft /></>),
  lista: (<><Box x={26} y={7} w={78} h={56} /><Text x={35} y={15} w={30} h={4} />{[27, 38, 49].map((y, i) => (<g key={y}><circle cx={37} cy={y + 1.5} r={2} fill="var(--c-ink)" /><Text x={44} y={y} w={[48, 38, 44][i]} soft /></g>))}</>),
  passos: (<><Box x={26} y={7} w={78} h={56} />{[15, 31, 47].map((y, i) => (<g key={y}><circle cx={39} cy={y + 4} r={5.5} fill="var(--c-inv)" /><text x={39} y={y + 6.5} fontSize={7} fontWeight={700} textAnchor="middle" fill="var(--c-inv-ink)">{i + 1}</text><Text x={50} y={y} w={[36, 30, 40][i]} /><Text x={50} y={y + 6} w={[44, 40, 34][i]} h={2} soft /></g>))}</>),
  linha: (<><Box x={8} y={12} w={114} h={46} /><path d="M18 27H112" stroke="var(--c-ink)" strokeWidth={1.5} opacity={0.4} />{[18, 50, 82].map((x) => (<g key={x}><circle cx={x + 4} cy={27} r={4} fill="var(--c-ink)" /><Text x={x} y={37} w={20} /><Text x={x} y={44} w={26} h={2} soft /></g>))}</>),
  mensagem: (<><Box x={14} y={14} w={102} h={42} /><rect x={22} y={22} width={14} height={14} rx={4} fill="var(--c-inv)" /><Text x={42} y={23} w={32} /><Text x={98} y={23} w={10} h={2.5} soft /><Text x={42} y={32} w={62} soft /><Text x={42} y={40} w={46} soft /></>),
};

export function Sketch({ of }: { of: Layout | ReadyKind }) {
  return <svg className="pv-lib-art" viewBox="0 0 130 70" aria-hidden="true">{drawings[of]}</svg>;
}
