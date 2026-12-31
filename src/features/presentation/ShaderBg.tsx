import { useEffect, useRef } from "react";
import { shadersIn } from "./shaderImport";

/**
 * Desenha um shader no canvas (WebGL). Aceita o estilo Shadertoy (`mainImage`, iTime, iResolution), o estilo
 * "puro" (main + u_time, u_resolution) e o GLSL novo (`#version 300 es`). O que vem de componente React passa
 * antes por shaderImport.ts.
 */
type GL = WebGLRenderingContext;
const context = (c: HTMLCanvasElement) => (c.getContext("webgl2") as GL | null) ?? c.getContext("webgl");

function wrap(src: string): { vert: string; frag: string } {
  const es3 = /^\s*#version\s+300/.test(src);
  const clean = src.replace(/^\s*#version[^\n]*\n/, "").replace(/^\s*precision[^;]*;/gm, "");
  // O app declara os uniforms; tira as declarações repetidas do arquivo.
  let body = clean.replace(/uniform\s+(?:\w+p\s+)?\w+\s+(iTime|iResolution|u_time|u_resolution)\s*;/g, "");
  if (/void\s+mainImage\s*\(/.test(body) && !/void\s+main\s*\(/.test(body)) body += es3 ? "\nout vec4 pvMain;\nvoid main(){mainImage(pvMain,gl_FragCoord.xy);}" : "\nvoid main(){mainImage(gl_FragColor,gl_FragCoord.xy);}";
  // O que o shader espera receber de cada ponto da tela: posição de 0 a 1, ou a do plano.
  const inputs = [...body.matchAll(/(?:^|[;}])\s*(?:varying|(?:smooth\s+)?in)\s+(?:\w+p\s+)?(\w+)\s+(\w+)\s*(?=;)/gm)];
  const give = (type: string, name: string) => (type === "vec2" ? "p*.5+.5" : type === "vec3" ? (/normal/i.test(name) ? "vec3(0.,0.,1.)" : "vec3(p,0.)") : type === "vec4" ? "vec4(p,0.,1.)" : "0.");
  const vert = `${es3 ? "#version 300 es\nin" : "attribute"} vec2 p;${inputs.map(([, type, name]) => `${es3 ? "out" : "varying"} highp ${type} ${name};`).join("")}void main(){${inputs.map(([, type, name]) => `${name}=${give(type, name)};`).join("")}gl_Position=vec4(p,0.,1.);}`;
  const head = `${es3 ? "#version 300 es\n" : ""}precision highp float;\nprecision highp int;\nuniform float iTime;uniform vec3 iResolution;uniform float u_time;uniform vec2 u_resolution;\n`;
  return { vert, frag: head + body };
}

/** Monta o programa num contexto; erro de compilação vira exceção. */
function build(gl: WebGLRenderingContext, code: string) {
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "erro no shader");
    return s;
  };
  const { vert, frag } = wrap(code);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "erro ao ligar o shader");
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const [uT, uR, ut, ur] = [u("iTime"), u("iResolution"), u("u_time"), u("u_resolution")];
  return {
    draw: (t: number) => {
      const { width: w, height: h } = gl.canvas;
      gl.viewport(0, 0, w, h);
      gl.uniform1f(uT, t);
      gl.uniform1f(ut, t);
      gl.uniform3f(uR, w, h, 1);
      gl.uniform2f(ur, w, h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    free: () => gl.deleteProgram(prog),
  };
}

/** Um contexto só, fora da tela, para testar o que entra e fazer as miniaturas. */
let spare: WebGLRenderingContext | null | undefined;
const bench = () => (spare === undefined || spare?.isContextLost() ? (spare = context(document.createElement("canvas"))) : spare);
export const hasWebgl = () => !!bench();

/** Testa o .glsl antes de usar: se não compilar, o fundo não troca e o botão de importar avisa. */
export function shaderCompiles(code: string): boolean {
  const gl = bench();
  if (!gl) return false;
  try {
    build(gl, code).free();
    return true;
  } catch {
    return false;
  }
}

/** Um shader colado ou de arquivo, já pronto para o canvas. Só passa o que compila e desenha alguma coisa. */
export function importShader(text: string): string {
  const found = shadersIn(text);
  if (!found.length) throw new Error("Não achei um shader nesse código. Alguns componentes usam uma biblioteca e não trazem o shader junto.");
  const gl = bench();
  if (!gl) throw new Error("A placa de vídeo não está disponível para desenhar shaders.");
  let blank = false;
  let why = "";
  for (const code of found) {
    try {
      const p = build(gl, code);
      gl.canvas.width = gl.canvas.height = 64;
      const px = new Uint8Array(64 * 64 * 4);
      const alive = [2, 9].some((t) => {
        p.draw(t);
        gl.readPixels(0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return px.some((v, i) => Math.abs(v - px[i % 4]) > 4);
      });
      p.free();
      if (alive) return code;
      blank = true;
    } catch (e) {
      why ||= e instanceof Error ? e.message.split("\n")[0] : "";
    }
  }
  throw new Error(blank ? "O shader abriu, mas saiu em branco: ele depende de uma imagem ou do mouse." : `O shader não funcionou aqui${why ? ` (${why})` : ""}.`);
}

const shots = new Map<string, string>();
/** Um quadro do fundo, para a miniatura. */
export function shaderShot(code: string): string | null {
  const known = shots.get(code);
  if (known) return known;
  const gl = bench();
  if (!gl) return null;
  gl.canvas.width = 304;
  gl.canvas.height = 140;
  const p = build(gl, code);
  p.draw(REST);
  const url = (gl.canvas as HTMLCanvasElement).toDataURL("image/webp", 0.9);
  p.free();
  shots.set(code, url);
  return url;
}

/** Parado, lento (sempre andando) ou um avanço a cada etapa, que volta quando a etapa volta. */
export type Motion = "parado" | "lento" | "etapas";
const REST = 9;
const PER_BEAT = 5; // segundos de animação por etapa
const GLIDE = 2200; // duração do avanço, em ms

/** Em que ponto cada fundo está: trocar o movimento ou abrir o Apresentar continua do mesmo quadro. */
const clocks = new Map<string, { now: number; /** Ponto da etapa zero. */ base: number }>();

export function ShaderBg({ code, motion = "lento", beat = 0 }: { code: string; motion?: Motion; beat?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const at = useRef(beat);
  at.current = beat;
  const before = useRef<Motion | null>(null);
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas && context(canvas);
    if (!canvas || !gl) return;
    let program: ReturnType<typeof build>;
    try {
      program = build(gl, code);
    } catch {
      return; // já testado em shaderCompiles; se falhar aqui, fica a cor do estilo
    }
    const clock = clocks.get(code) ?? { now: REST + at.current * PER_BEAT, base: REST };
    clocks.set(code, clock);
    let frame = 0;
    let last = performance.now();
    let glide: { from: number; to: number; start: number } | null = null;
    const paint = () => program.draw(clock.now);
    const tick = () => {
      const t = performance.now();
      if (motion === "lento") clock.now += Math.min(0.25, (t - last) / 1000); // janela escondida não faz a imagem pular
      else if (glide) {
        const k = Math.min(1, (t - glide.start) / GLIDE);
        clock.now = glide.from + (glide.to - glide.from) * (1 - (1 - k) ** 3);
        if (k === 1) glide = null;
      }
      last = t;
      paint();
      if (motion === "lento" || glide) frame = requestAnimationFrame(tick);
    };
    const size = new ResizeObserver(() => {
      if (canvas.width === canvas.clientWidth && canvas.height === canvas.clientHeight) return;
      [canvas.width, canvas.height] = [canvas.clientWidth, canvas.clientHeight];
      paint();
    });
    [canvas.width, canvas.height] = [canvas.clientWidth, canvas.clientHeight];
    size.observe(canvas);
    wake.current = () => {
      const to = clock.base + at.current * PER_BEAT;
      if (motion !== "etapas" || to === (glide?.to ?? clock.now)) return;
      // Pulo de capítulo não corre a animação inteira.
      const from = to + Math.max(-2 * PER_BEAT, Math.min(2 * PER_BEAT, clock.now - to));
      glide = { from, to, start: performance.now() };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    };
    tick();
    if (motion === "etapas" && before.current && before.current !== motion) {
      // Acabou de ser escolhido: anda um trecho na hora, para mostrar o que faz.
      clock.base = clock.now + PER_BEAT - at.current * PER_BEAT;
    }
    before.current = motion;
    wake.current();
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      wake.current = () => {};
      program.free();
    };
  }, [code, motion]);
  useEffect(() => wake.current(), [beat]);

  return <canvas ref={ref} className="ap-bg full ap-imported" />;
}
