import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "./icons";
import { asciiLines, cap5Steps, grainStripes, images, mosaicRows, type BackgroundId } from "./data";

/*
 * Conteúdo do canvas: o estilo de cada vídeo, independente do tema do app.
 * Coordenadas em px do canvas do pen (1440×866). Nós, selos e pontos como no pen;
 * os conectores ligam os pontos do pen com curvas (o pen não expõe a geometria).
 */

type Pt = [number, number];

function pos(x: number, y: number, w?: number, extra?: CSSProperties): CSSProperties {
  return { left: x, top: y, ...(w ? { width: w } : {}), ...extra };
}

/** Nó do mapa (#ECEBE7, r16, padding 8, gap 8). `step` marca a etapa de revelação. */
function Node({ x, y, w, step, dim, className, style, children }: {
  x: number; y: number; w: number; step?: number; dim?: boolean; className?: string; style?: CSSProperties; children: ReactNode;
}) {
  return (
    <div className={["ap-node", dim && "dim", className].filter(Boolean).join(" ")} data-step={step} style={pos(x, y, w, style)}>
      {children}
    </div>
  );
}

function Head({ icon, label }: { icon: string; label: string }) {
  return (
    <div className="ap-node-head">
      <Icon name={icon} size={15} />
      <span className="label">{label}</span>
      <Icon name="ellipsis" size={15} className="more" />
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <div className="ap-node-row">
      <span className="label">{label}</span>
      {value && <span className="value">{value}</span>}
    </div>
  );
}

function Badge({ x, y, n }: { x: number; y: number; n: number }) {
  return <span className="ap-badge" style={pos(x, y)}>{n}</span>;
}

function Dot({ x, y, on }: { x: number; y: number; on?: boolean }) {
  return <span className={on ? "ap-dot on" : "ap-dot"} style={pos(x, y)} />;
}

type Link = { a: Pt; b: Pt; color: string; w: number; vertical?: boolean; dash?: string };

/** Curva entre os centros de dois pontos do pen (8×8). */
function Links({ links, size = [1440, 866] }: { links: Link[]; size?: Pt }) {
  return (
    <svg className="ap-links" width={size[0]} height={size[1]} viewBox={`0 0 ${size[0]} ${size[1]}`} aria-hidden="true">
      {links.map((l, i) => {
        const [x1, y1] = l.a;
        const [x2, y2] = l.b;
        const d = l.vertical
          ? `M${x1} ${y1} C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`
          : `M${x1} ${y1} C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;
        return <path key={i} d={d} fill="none" stroke={l.color} strokeWidth={l.w} strokeLinecap="round" strokeDasharray={l.dash} />;
      })}
    </svg>
  );
}

const c = (x: number, y: number): Pt => [x + 4, y + 4];
const ORANGE = "#E8572B";
const LIGHT = "#B9B7B0";
const DARK = "#6F746F";

function Note({ x, y, w, rot, text }: { x: number; y: number; w: number; rot: number; text: string }) {
  return (
    <div className="ap-note" style={pos(x, y, w, { transform: `rotate(${-rot}deg)` })}>
      <span className="label">Só você vê</span>
      <p>{text}</p>
    </div>
  );
}

/* ---------- Capítulo 1 · A confissão (L3ptuX) ---------- */

export function Cap1() {
  return (
    <>
      <Links
        links={[
          { a: c(1016, 616), b: c(1078, 556), color: LIGHT, w: 2 },
          { a: c(436, 416), b: c(596, 596), color: LIGHT, w: 2 },
          { a: c(976, 266), b: c(1036, 256), color: LIGHT, w: 2 },
          { a: c(436, 376), b: c(556, 246), color: ORANGE, w: 2.5 },
        ]}
      />
      <Node x={120} y={330} w={320} step={1}>
        <Head icon="list-tree" label="Capítulo 1" />
        <div className="ap-node-title big">A confissão</div>
      </Node>
      <Node x={560} y={120} w={420} step={2}>
        <Head icon="image" label="Foto · sua" />
        <div className="ap-photo" style={{ height: 260, backgroundImage: `url(${images.foto})` }} role="img" aria-label="Foto: o celular virado na mesa" />
        <div className="ap-node-row">
          <span className="label">23h07 · o celular virado na mesa</span>
          <Icon name="crop" size={14} className="crop" />
        </div>
      </Node>
      <div className="ap-notif" data-step={3} style={pos(1040, 200, 300)}>
        <div className="head">
          <span className="app"><Icon name="message-circle" size={12} /></span>
          <span className="app-name">MENSAGENS</span>
          <span className="time">23:07</span>
        </div>
        <span className="from">Chefe</span>
        <p>Consegue ver isso agora? É rapidinho.</p>
      </div>
      <div className="ap-quote" data-step={4} style={pos(600, 540, 420)}>
        <span className="label">FRASE DO CAPÍTULO</span>
        <p>Dois anos respondendo tudo na hora. Achando que era isso que me fazia bom.</p>
      </div>
      <div className="ap-polaroid" style={pos(1080, 470, 220, { transform: "rotate(3deg)" })}>
        <div className="ap-photo" style={{ height: 150, borderRadius: 9, backgroundImage: `url(${images.quarto})` }} role="img" aria-label="Foto: o escritório no quarto" />
        <span>o escritório no quarto</span>
      </div>
      <Dot x={436} y={376} on />
      <Dot x={556} y={246} on />
      <Dot x={976} y={266} />
      <Dot x={1036} y={256} />
      <Dot x={436} y={416} />
      <Dot x={596} y={596} />
      <Dot x={1016} y={616} />
      <Dot x={1078} y={556} />
      <Badge x={110} y={320} n={1} />
      <Badge x={550} y={110} n={2} />
      <Badge x={1030} y={190} n={3} />
      <Badge x={590} y={530} n={4} />
      <Note x={150} y={560} w={190} rot={-2} text="Mostrar a foto em silêncio por 2 segundos antes de falar." />
    </>
  );
}

/* ---------- Capítulo 2 · Disponível o tempo todo (jp3TG, formatos de card) ---------- */

const timeline = [
  { x: 10, hour: "19h", event: "saí do trabalho" },
  { x: 174, hour: "21h40", event: "“só uma coisinha”" },
  { x: 344, hour: "23h07", event: "mensagem do chefe", on: true },
  { x: 494, hour: "0h30", event: "ainda respondendo" },
];

const checklist = [
  { text: "Olha o celular no jantar", on: true },
  { text: "Responde em menos de 5 min, sempre", on: true },
  { text: "Sente culpa ao ficar offline", on: true },
  { text: "Avisou a equipe do seu horário", on: false },
];

export function Cap2() {
  return (
    <>
      <Links
        links={[
          { a: c(296, 286), b: c(296, 426), color: LIGHT, w: 2, vertical: true },
          { a: c(826, 254), b: c(876, 426), color: LIGHT, w: 2, vertical: true },
          { a: c(1056, 176), b: c(1106, 166), color: LIGHT, w: 2 },
          { a: c(526, 166), b: c(596, 156), color: ORANGE, w: 2.5 },
        ]}
      />
      <span className="ap-tag" style={pos(112, 90)}>TIPOGRAFIA SOLTA · SEM CARTÃO</span>
      <p className="ap-loose" data-step={1} style={pos(110, 110, 420)}>Status verde virou prova de esforço.</p>
      <Node x={600} y={96} w={460} step={2}>
        <Head icon="columns-2" label="Antes × depois" />
        <div className="ap-cols">
          <div className="before">
            <span className="label">ANTES</span>
            <span>respondia em 2 min</span>
            <span>7 dias por semana</span>
            <span>notificação ligada até 1h</span>
          </div>
          <div className="after">
            <span className="label">DEPOIS</span>
            <span>respondo das 9h às 19h</span>
            <span>fim de semana offline</span>
            <span>ninguém reclamou</span>
          </div>
        </div>
      </Node>
      <Node x={1110} y={96} w={240} step={3}>
        <Head icon="circle-gauge" label="Dado" />
        <div className="ap-ring">
          <svg width={130} height={130} viewBox="0 0 130 130" aria-hidden="true">
            <circle cx={65} cy={65} r={59.15} fill="none" stroke="#D6D5CF" strokeWidth={11.7} />
            {/* Valor: começa em 90° (topo) e varre 120° no sentido horário */}
            <path d={arc(65, 65, 59.15, -90, 30)} fill="none" stroke={ORANGE} strokeWidth={11.7} />
          </svg>
          <span className="num">+48,5</span>
          <span className="unit">min por dia</span>
        </div>
        <span className="ap-caption">primeiras semanas de remoto · NBER</span>
      </Node>
      <Node x={600} y={430} w={560} step={4}>
        <Head icon="history" label="Uma noite qualquer" />
        <div className="ap-timeline">
          <span className="line" />
          {timeline.map((t) => (
            <div key={t.hour} className={t.on ? "mark on" : "mark"} style={{ left: t.x - 2 }}>
              <span className="hour">{t.hour}</span>
              <span className="ring" />
              <span className="event">{t.event}</span>
            </div>
          ))}
        </div>
      </Node>
      <Node x={110} y={430} w={380} step={5}>
        <Head icon="list-checks" label="Sinais de que você está sempre disponível" />
        {checklist.map((i) => (
          <div key={i.text} className={i.on ? "ap-check on" : "ap-check"}>
            <Icon name={i.on ? "square-check" : "square"} size={16} />
            <span>{i.text}</span>
          </div>
        ))}
      </Node>
      <Dot x={526} y={166} on />
      <Dot x={596} y={156} on />
      <Dot x={1056} y={176} />
      <Dot x={1106} y={166} />
      <Dot x={826} y={254} />
      <Dot x={876} y={426} />
      <Dot x={296} y={286} />
      <Dot x={296} y={426} />
      <Badge x={96} y={96} n={1} />
      <Badge x={590} y={86} n={2} />
      <Badge x={1100} y={86} n={3} />
      <Badge x={590} y={420} n={4} />
      <Badge x={100} y={420} n={5} />
    </>
  );
}

function arc(cx: number, cy: number, r: number, fromDeg: number, toDeg: number) {
  const p = (d: number) => [cx + r * Math.cos((d * Math.PI) / 180), cy + r * Math.sin((d * Math.PI) / 180)];
  const [x1, y1] = p(fromDeg);
  const [x2, y2] = p(toDeg);
  const large = toDeg - fromDeg > 180 ? 1 : 0;
  return `M${x1} ${y1} A${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
}

/* ---------- Capítulo 3 · A urgência que podia esperar (barras C, qMEZQ) ---------- */

export function Cap3() {
  return (
    <>
      <Links
        links={[
          { a: c(336, 206), b: c(426, 366), color: DARK, w: 2 },
          { a: c(786, 341), b: c(876, 254), color: ORANGE, w: 2.5 },
          { a: c(786, 391), b: c(876, 496), color: LIGHT, w: 2 },
          { a: c(606, 445), b: c(616, 501), color: LIGHT, w: 2, vertical: true },
          { a: c(1196, 496), b: c(1266, 677), color: DARK, w: 2 },
        ]}
      />
      <Dot x={336} y={206} />
      <Dot x={426} y={366} />
      <Dot x={786} y={341} on />
      <Dot x={876} y={254} on />
      <Dot x={786} y={391} />
      <Dot x={876} y={496} />
      <Dot x={606} y={445} />
      <Dot x={616} y={501} />
      <Dot x={1196} y={496} />
      <Dot x={1266} y={677} />
      <Node x={90} y={160} w={250} dim>
        <Head icon="list-tree" label="Cap. 2 · Disponível o tempo todo" />
        <Row label="4 etapas" />
      </Node>
      <Node x={430} y={292} w={360} step={1}>
        <Head icon="list-tree" label="Capítulo 3" />
        <div className="ap-node-title">A urgência que podia esperar</div>
        <Row label="Etapas de revelação" value="4" />
      </Node>
      <Node x={880} y={150} w={320} step={2}>
        <Head icon="chart-no-axes-column" label="Dado" />
        <div className="ap-node-num">+8,2%</div>
        <Row label="mensagens fora do horário" value="1º ano" />
        <Row label="fonte" value="2021" />
      </Node>
      <Node x={880} y={430} w={320} step={3}>
        <Head icon="message-square" label="Comentário do público" />
        <p className="ap-node-quote">“Recebo mensagem às 23h e é sempre coisa que podia esperar.”</p>
        <Row label="curtidas" value="41" />
      </Node>
      <Node x={470} y={505} w={300} step={4}>
        <Head icon="user-round" label="Sua história" />
        <p className="ap-node-text">O fim de semana perdido por um “urgente” que esperou até segunda.</p>
      </Node>
      <Node x={1270} y={640} w={250} dim>
        <Head icon="list-tree" label="Cap. 4 · E no Brasil?" />
        <Row label="3 etapas" />
      </Node>
      <Badge x={420} y={282} n={1} />
      <Badge x={870} y={140} n={2} />
      <Badge x={870} y={420} n={3} />
      <Badge x={460} y={495} n={4} />
      <Note x={110} y={520} w={200} rot={2} text="Contar o fim de semana antes de mostrar o número." />
    </>
  );
}

/* ---------- Capítulo 3 com o template "Fluxo com seções" (xRlIO, estilo Noite + verde) ---------- */

function FlowIcon({ x, y, icon, fill, label }: { x: number; y: number; icon: string; fill: string; label: string }) {
  return (
    <>
      <span className="ap-flow-icon" style={pos(x, y, undefined, { background: fill })}>
        <Icon name={icon} size={24} />
      </span>
      <span className="ap-flow-label" style={pos(x - 22, y + 64, 100)}>{label}</span>
    </>
  );
}

export function Cap3Flow() {
  return (
    <>
      <div className="ap-section" data-step={1} style={pos(352, 70, 736, { height: 180, "--c": "#2FBF71" } as CSSProperties)}>
        <span className="title">SEÇÃO · A MENSAGEM</span>
        <span className="value">23h07</span>
        <FlowIcon x={60} y={62} icon="user-round" fill="#3A3E47" label="Chefe" />
        <div className="ap-mock-msg" style={pos(170, 40)}>
          <span className="lights"><i style={{ background: "#FF5F57" }} /><i style={{ background: "#FEBC2E" }} /><i style={{ background: "#28C840" }} /></span>
          <span className="title">Mensagens</span>
          <span className="bubble">Consegue ver isso agora?</span>
          <span className="time">23:07</span>
        </div>
        <FlowIcon x={500} y={62} icon="bell-ring" fill="#2FBF71" label="Notificação" />
      </div>
      <div className="ap-section" data-step={2} style={pos(352, 266, 736, { height: 200, "--c": "#A37BF0" } as CSSProperties)}>
        <span className="title">SEÇÃO · A RESPOSTA</span>
        <span className="value">2 min</span>
        <FlowIcon x={60} y={72} icon="smartphone" fill="#7C5CE0" label="Você" />
        <div className="ap-mock-phone" style={pos(220, 30)}>
          <i style={{ width: 60 }} />
          <i style={{ width: 70, background: "#7C5CE055" }} />
          <i style={{ width: 44 }} />
          <span className="typing"><b /><b /><b /></span>
        </div>
        <FlowIcon x={500} y={72} icon="check-check" fill="#7C5CE0" label="Respondido" />
      </div>
      <div className="ap-section" data-step={3} style={pos(352, 482, 736, { height: 190, "--c": "#5B8BD9" } as CSSProperties)}>
        <span className="title">SEÇÃO · O CUSTO</span>
        <span className="value">+8,2%</span>
        <FlowIcon x={60} y={64} icon="calendar-x-2" fill="#3B6FD1" label="Fim de semana" />
        <div className="ap-flow-card" style={pos(220, 46, 300)}>
          <span className="label">MENSAGENS FORA DO HORÁRIO</span>
          <span className="num">+8,2% no 1º ano</span>
        </div>
      </div>
      <Links
        links={[
          { a: [468, 160], b: [522, 160], color: "#2FBF71", w: 2, dash: "6 6" },
          { a: [712, 160], b: [852, 160], color: "#2FBF71", w: 2, dash: "6 6" },
          { a: [468, 366], b: [572, 366], color: "#A37BF0", w: 2, dash: "6 6" },
          { a: [668, 366], b: [852, 366], color: "#A37BF0", w: 2, dash: "6 6" },
          { a: [468, 574], b: [572, 574], color: "#5B8BD9", w: 2, dash: "6 6" },
        ]}
      />
    </>
  );
}

/* Player do trecho: toca o corte 0:12–0:24 em loop (o pen mostra o quadro parado em 0:12). */
const clipStart = 12;
const clipEnd = 24;
const clipTotal = 38;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Player() {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(clipStart);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((v) => (v + 1 > clipEnd ? clipStart : v + 1)), 1000);
    return () => clearInterval(id);
  }, [playing]);
  return (
    <div className="ap-player" style={{ backgroundImage: `url(${images.reportagem})` }}>
      <span className="shade" />
      <button
        type="button"
        className="play"
        aria-label={playing ? "Pausar o trecho" : "Tocar o trecho"}
        aria-pressed={playing}
        onClick={() => setPlaying(!playing)}
        style={playing ? { opacity: 0.35 } : undefined}
      >
        <Icon name={playing ? "pause" : "play"} size={24} />
      </button>
      <div className="controls">
        <span>{mmss(t)}</span>
        <span className="bar"><i style={playing || t !== clipStart ? { width: `${(t / clipTotal) * 100}%` } : undefined} /></span>
        <span>{mmss(clipTotal)}</span>
        <Icon name="volume-x" size={14} />
      </div>
    </div>
  );
}

/* ---------- Capítulo 4 · E no Brasil? (tTMsn, capítulo com vídeo) ---------- */

export function Cap4() {
  return (
    <>
      <Links
        links={[
          { a: c(856, 606), b: c(956, 596), color: LIGHT, w: 2 },
          { a: c(406, 406), b: c(556, 586), color: LIGHT, w: 2 },
          { a: c(1036, 226), b: c(1096, 216), color: LIGHT, w: 2 },
          { a: c(406, 376), b: c(516, 266), color: ORANGE, w: 2.5 },
        ]}
      />
      <Node x={110} y={330} w={300} step={1}>
        <Head icon="list-tree" label="Capítulo 4" />
        <div className="ap-node-title big">E no Brasil?</div>
      </Node>
      <Node x={520} y={110} w={520} step={2}>
        <Head icon="clapperboard" label="Vídeo · trecho de reportagem" />
        <Player />
        <div className="ap-chips">
          <span><Icon name="scissors" size={13} />Corte 0:12–0:24</span>
          <span><Icon name="volume-x" size={13} />Sem som na gravação</span>
          <span><Icon name="repeat" size={13} />Em loop</span>
        </div>
      </Node>
      <Node x={1100} y={120} w={280} step={3}>
        <Head icon="scale" label="Direito à desconexão" />
        <div className="ap-country"><Icon name="circle-check" size={15} color="#3E8E5A" /><span className="name">França</span><span className="year">2017</span></div>
        <div className="ap-country"><Icon name="circle-check" size={15} color="#3E8E5A" /><span className="name">Portugal</span><span className="year">2021</span></div>
        <div className="ap-country"><Icon name="circle-dashed" size={15} color="#C98A1B" /><span className="name">Brasil</span><span className="year pending">em tramitação</span></div>
      </Node>
      <Node x={560} y={520} w={300} step={4}>
        <Head icon="chart-no-axes-column" label="Dado" />
        <div className="ap-node-num mid">9,5 mi</div>
        <Row label="trabalhando de casa" value="2022" />
      </Node>
      <div className="ap-node ap-linkcard" style={pos(960, 560, 320)}>
        <span className="site">V</span>
        <span className="text">
          <span className="title">Direito à desconexão: o que diz a lei</span>
          <span className="domain">valor.globo.com · seu link</span>
        </span>
        <Icon name="external-link" size={14} className="open" />
      </div>
      <Dot x={406} y={376} on />
      <Dot x={516} y={266} on />
      <Dot x={1036} y={226} />
      <Dot x={1096} y={216} />
      <Dot x={406} y={406} />
      <Dot x={556} y={586} />
      <Dot x={856} y={606} />
      <Dot x={956} y={596} />
      <Badge x={100} y={320} n={1} />
      <Badge x={510} y={100} n={2} />
      <Badge x={1090} y={110} n={3} />
      <Badge x={550} y={510} n={4} />
    </>
  );
}

/* ---------- Capítulo 5 · Por onde começar (yG2mm, cartões de vidro) ---------- */

export function Cap5() {
  return (
    <>
      <div className="ap-glass title" data-step={1} style={pos(150, 300, 420)}>
        <span className="kicker">CAPÍTULO 5</span>
        <span className="name">Por onde começar</span>
      </div>
      {cap5Steps.map((s, i) => (
        <div key={s.title} className="ap-glass step" data-step={i + 2} style={pos(640, 200 + i * 150, 360, i === 2 ? { opacity: 0.45 } : undefined)}>
          <span className="n">{i + 1}</span>
          <span className="text">
            <span className="t">{s.title}</span>
            <span className="s">{s.sub}</span>
          </span>
        </div>
      ))}
    </>
  );
}

/* ---------- Fundos (miniatura 160×70 do pen; no canvas, esticados) ---------- */

export function Background({ id, full }: { id: BackgroundId; full?: boolean }) {
  if (id === "granulado") {
    return (
      <div className={full ? "ap-bg granulado full" : "ap-bg granulado"}>
        {full &&
          grainStripes.map(([x, w, a]) => (
            <i key={x} style={{ left: `${(x / 1440) * 100}%`, width: `${(w / 1440) * 100}%`, background: `linear-gradient(#00000000, #000000${a}, #00000000)` }} />
          ))}
      </div>
    );
  }
  if (id === "faixas") {
    return (
      <div className="ap-bg faixas">
        {[0, 24, 48, 72, 96, 120, 144].map((x, i) => (
          <i key={x} style={{ left: `${(x / 160) * 100}%`, top: `${((-10 + i * 6) / 70) * 100}%` }} />
        ))}
      </div>
    );
  }
  if (id === "persianas") return <div className="ap-bg persianas" />;
  if (id === "brilho") return <div className="ap-bg brilho" />;
  if (id === "ascii") {
    return (
      <div className="ap-bg ascii">
        {asciiLines.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
    );
  }
  if (id === "mosaico") {
    return (
      <div className="ap-bg mosaico">
        {Array.from({ length: 7 }, (_, r) =>
          Array.from({ length: 16 }, (_, k) => <i key={`${r}-${k}`} style={{ background: mosaicRows[r % 2][k % 6] }} />),
        )}
      </div>
    );
  }
  if (id === "video") {
    return (
      <div className="ap-bg video">
        <span><Icon name="film" size={16} /></span>
      </div>
    );
  }
  return <div className="ap-bg padrao" />;
}
