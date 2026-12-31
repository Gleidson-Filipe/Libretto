/**
 * Traz para o canvas um shader colado ou de arquivo: .glsl, Shadertoy ou o código de um componente React
 * (21st.dev e afins). O componente nunca roda: só o texto do shader é lido, e os ajustes dele (cor, escala…)
 * viram constantes com o valor padrão escrito no próprio código.
 */

type Values = number[];
const LITERAL = String.raw`(-?(?:0x[\da-fA-F]+|\d*\.?\d+(?:e-?\d+)?)\b|["'\x60]#[\da-fA-F]{3,8}["'\x60]|\[[^\]]*\]|true\b|false\b|new\s+[\w.]+\([^()]*\))`;
const escape = (s: string) => s.replace(/[$]/g, "\\$&");

function hex(h: string): Values {
  const s = h.length <= 4 ? [...h].map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
}
const numbers = (s: string): Values => (s.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number);

function literal(raw: string): Values | null {
  const s = raw.trim();
  const colors = [...s.matchAll(/["'`]#([\da-fA-F]{3,8})["'`]/g)];
  if (colors.length) return colors.flatMap((m) => hex(m[1].slice(0, m[1].length === 8 ? 6 : undefined)));
  const packed = s.match(/^(?:new\s+[\w.]*Color\(\s*)?0x([\da-fA-F]{6})\)?$/);
  if (packed) return hex(packed[1]);
  if (s === "true" || s === "false") return [s === "true" ? 1 : 0];
  if (/^-?[\d.]+(?:e-?\d+)?$/.test(s)) return [Number(s)];
  const list = s.match(/^(?:new\s+(Float32Array|[\w.]*(?:Vector\d|Vec\d|Color))\s*)?([[(][\s\S]*[\])])$/);
  // Só números: com nome dentro, quem resolve é o nome. `new Float32Array(12)` é tamanho, não valor.
  if (list && !/[a-df-z_$]/i.test(list[2]) && !(list[1] === "Float32Array" && !list[2].includes("["))) {
    const v = numbers(list[2]);
    return v.length ? v : null;
  }
  return null;
}

/** Valor padrão de um nome do componente: `speed = 1`, `color: "#fff"`, `const X = [..]`. */
function lookup(js: string, name: string): Values | null {
  const m = js.match(new RegExp(String.raw`\b${escape(name)}["']?\s*(?:=|:|\?\?)\s*(?:\{\s*value\s*:\s*)?${LITERAL}`));
  return m ? literal(m[1]) : null;
}

function resolve(js: string, expr: string): Values | null {
  const e = expr.trim();
  const direct = literal(e);
  if (direct) return direct;
  // `ligado ? a : b`: fica o lado de quem não mexeu em nada.
  const choice = e.match(/\?(?![.?])[^:]*:([^:]*)$/);
  if (choice) return resolve(js, choice[1]);
  const names = (e.match(/[A-Za-z_$][\w$]*/g) ?? []).filter((n) => !/^(Math|PI|new|THREE|Color|Vector\d|Vec\d|Float32Array|state|current|value|props?|s|ref|window)$/.test(n));
  for (const n of [...new Set(names)].reverse()) {
    const v = lookup(js, n);
    if (v) return /Math\.PI/.test(e) && /180/.test(e) ? v.map((x) => (x * Math.PI) / 180) : v;
  }
  return null;
}

/** Argumentos até o parêntese que fecha. */
function argsFrom(js: string, at: number): string {
  let depth = 1;
  for (let i = at; i < js.length; i++) {
    if ("([{".includes(js[i])) depth++;
    else if (")]}".includes(js[i]) && --depth === 0) return js.slice(at, i);
  }
  return "";
}

/** O que o componente manda para um uniform, como está escrito. */
function sent(js: string, name: string): string | null {
  const n = escape(name);
  const obj = new RegExp(String.raw`\b${n}["']?\s*:\s*\{\s*(?:type\s*:\s*["']\w+["']\s*,\s*)?value\s*:\s*`).exec(js);
  if (obj) return argsFrom(js, obj.index + obj[0].length).replace(/,\s*(?:type\s*:.*)?$/, "");
  const call = new RegExp(String.raw`uniform[1-4]u?[fi]v?\s*\([^;]*?\b${n}\b["']?\s*\)?\s*,`).exec(js);
  if (call) return argsFrom(js, call.index + call[0].length);
  // const x = gl.getUniformLocation(p, "nome"); … uniform1f(x, valor)
  const slot = new RegExp(String.raw`([\w$]+)\s*[=:]\s*[\w.$]+\.getUniformLocation\([^)]*["']${n}["']`).exec(js);
  const late = slot && new RegExp(String.raw`uniform[1-4]u?[fi]v?\s*\(\s*(?:[\w$]+\.)*${escape(slot[1])}\s*,`).exec(js);
  return late ? argsFrom(js, late.index + late[0].length) : null;
}

const sizeOf = (type: string) => (/[234]$/.test(type) ? Number(type.slice(-1)) : 1);
const float = (n: number) => (Number.isInteger(n) ? `${n}.0` : String(Number(n.toFixed(5))));
const write = (type: string, v: Values) => (type === "bool" ? String(!!v[0]) : type === "int" ? String(Math.round(v[0])) : type === "float" ? float(v[0]) : `${type}(${v.map(type.startsWith("i") ? (x) => String(Math.round(x)) : float).join(",")})`);
const tints: Values[] = [[0.1, 0.12, 0.3], [0.32, 0.4, 0.95], [0.62, 0.85, 1], [0.95, 0.55, 0.45]];

/** Uma medida escrita em palavras ("canvas width", "seconds * 0.48") vira conta de GLSL; o que é do mouse vira zero. */
function spelled(part: string): string {
  const s = part.trim().replace(/\bcanvas\s+width\b/gi, "iResolution.x").replace(/\bcanvas\s+height\b/gi, "iResolution.y").replace(/\b(?:seconds|time)\b/gi, "iTime");
  if (!/^[\d.\s*+/()-]+$/.test(s.replace(/iResolution\.[xy]|iTime/g, "1"))) return "0.0";
  return s.replace(/(?<![\w.])\d+(?![\w.])/g, "$&.0");
}

/**
 * Valores anotados nos comentários, como o Shader Builder do 21st.dev exporta:
 * `// u_shape = vec4(1.26, 0.35, …)` e, nas listas, `// u_colors[8]` seguido de uma linha por item.
 */
function noted(text: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  let list: string[] | null = null;
  for (const line of text.split("\n")) {
    const note = line.match(/^\s*(?:\/\/|\/?\*)\s*(.*?)\s*(?:\*\/)?$/)?.[1];
    if (note === undefined) {
      list = null;
      continue;
    }
    const value = (type: string, args: string) => (type === "float" ? spelled(args) : `${type}(${args.split(",").map(spelled).join(",")})`);
    const one = note.match(/^(\w+)\s*=\s*(vec[234])\s*\((.*)\)[;,]?$/) ?? note.match(/^(\w+)\s*=\s*()(-?[\d.]+)[;,]?$/);
    const item = note.match(/^(vec[234])\s*\((.*)\)[;,]?$/);
    const head = note.match(/^(\w+)\s*\[\s*\w+\s*\]/);
    if (one) out.set(one[1], [value(one[2] || "float", one[3])]);
    if (head) out.set(head[1], (list = []));
    else if (item && list) list.push(value(item[1], item[2]));
    else list = null;
  }
  return out;
}

/** Deixa o shader sozinho: só tempo e tamanho da tela vêm de fora. */
function alone(glsl: string, js: string): string {
  const notes = noted(`${glsl}\n${js}`);
  let src = glsl.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, "").replace(/^\s*#(?:include|extension)[^\n]*$/gm, "");
  const wantsNew = /\b(?:dFdx|dFdy|fwidth)\b/.test(src) || /uniform\s+(?:\w+p\s+)?\w+\s+\w+\s*\[/.test(src);
  if (wantsNew && !/#version\s+300/.test(src)) {
    src = `#version 300 es\n${src.replace(/^\s*#version[^\n]*\n/, "").replace(/\bvarying\b/g, "in").replace(/\btexture(?:2D|Cube)\s*\(/g, "texture(")}`;
    if (/gl_FragColor/.test(src)) src = src.replace(/^(#version[^\n]*\n)/, "$1out highp vec4 pvOut;\n").replace(/gl_FragColor/g, "pvOut");
  }
  // `iResolution` do app tem três medidas; muito componente declara com duas.
  if (/uniform\s+(?:\w+p\s+)?vec2\s+iResolution\s*;/.test(src)) src = src.replace(/uniform\s+(?:\w+p\s+)?vec2\s+iResolution\s*;/, "").replace(/\biResolution\b/g, "iResolution.xy");
  let tint = 0;
  // Paleta do componente (`colorStops = ["#…", "#…"]`), para listas de cor montadas na hora.
  const palette = [...js.matchAll(/\b\w*(?:colou?rs?|stops|palette)\w*\s*[=:]\s*(\[[^\]]*#[^\]]*\])/gi)].map((m) => literal(m[1])).find((v) => v && v.length >= 6) ?? null;
  const defs = Object.fromEntries([...src.matchAll(/#define\s+(\w+)\s+(\d+)/g)].map((m) => [m[1], Number(m[2])]));
  src = src.replace(/(?:layout\s*\([^)]*\)\s*)?\buniform\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+([^;]+);/g, (whole, type: string, list: string) => {
    if (type.startsWith("sampler")) return whole;
    return list.split(",").map((item) => {
      const [, name, count] = item.trim().match(/^(\w+)\s*(?:\[\s*(\w+)\s*\])?/) ?? [];
      if (!name || /^(iTime|iResolution|u_time|u_resolution)$/.test(name)) return name ? "" : whole;
      const size = sizeOf(type);
      const note = notes.get(name);
      if (note?.length && !count && (type === "float" || note[0].startsWith(type))) return `#define ${name} (${note[0]})`;
      const expr = sent(js, name) ?? "";
      if (type === "float" && !count && (/time|clock/i.test(name) || /\b(?:elapsed\w*|performance\.now|getElapsedTime|phase|clock)\b/.test(expr))) return `#define ${name} iTime`;
      if ((type === "vec2" || type === "vec3") && !count && (/resol|viewport|canvas|screen|size$|view$/i.test(name) || /width/i.test(expr))) return `#define ${name} iResolution${type === "vec2" ? ".xy" : ""}`;
      const n = count ? (defs[count] ?? (Number(count) || 1)) : 1;
      if (note?.length && count && note.every((v) => v.startsWith(type))) return `const ${type} ${name}[${n}]=${type}[${n}](${Array.from({ length: n }, (_, i) => note[Math.min(i, note.length - 1)]).join(",")});`;
      const pointer = /mouse|pointer|cursor|drag/i.test(name);
      const colors = size === 3 && !!count && /colou?r|stop|palette/i.test(name);
      if (type === "int" && palette && /\.length\b/.test(expr)) return `const int ${name}=${palette.length / 3};`;
      const got = pointer ? null : ((colors && palette) || null) ?? (resolve(js, expr) ?? lookup(js, name) ?? lookup(js, name.replace(/^u_?/, "").replace(/^./, (c) => c.toLowerCase())));
      const one = (i: number): Values => {
        const part = got?.slice(i * size, i * size + size);
        if (part?.length === size) return part;
        if (got?.length === 1 && size > 1) return Array(size).fill(got[0]);
        if (got && size === 4 && got.length >= 3) return [...got.slice(0, 3), 1];
        if (pointer) return Array(size).fill(/mouse|cursor/i.test(name) && size === 2 ? 0.5 : 0);
        if (size === 3 || (size === 4 && (!count || /colou?r|stop|palette/i.test(name)))) return [...tints[tint++ % tints.length], 1].slice(0, size);
        return Array(size).fill(count || size === 2 ? 0 : 1);
      };
      if (/^mat/.test(type)) return `const ${type} ${name}=${type}(1.0);`;
      if (count) return `const ${type} ${name}[${n}]=${type}[${n}](${Array.from({ length: n }, (_, i) => write(type, one(i))).join(",")});`;
      return `const ${type} ${name}=${write(type, one(0))};`;
    }).map((l) => `\n${l}\n`).join("");
  });
  const has = (n: string) => new RegExp(`\\b${n}\\b`).test(src) && !new RegExp(`(?:uniform|const|define)[^;\\n]*\\b${n}\\b`).test(src);
  const extra = [has("iMouse") && "#define iMouse vec4(0.0)", has("iTimeDelta") && "#define iTimeDelta 0.0167", has("iFrame") && "#define iFrame int(iTime*60.0)", ...[0, 1, 2, 3].map((i) => has(`iChannel${i}`) && `uniform sampler2D iChannel${i};`)].filter(Boolean).join("\n");
  if (!extra) return src;
  return /^\s*#version/.test(src) ? src.replace(/^(\s*#version[^\n]*\n)/, `$1${extra}\n`) : `${extra}\n${src}`;
}

const isFragment = (s: string) => /void\s+main(?:Image)?\s*\(/.test(s) && !/gl_Position/.test(s) && /gl_FragColor|mainImage|\bout\s+(?:\w+p\s+)?vec4/.test(s);

/** O nome que o próprio código traz: o título no comentário do topo ou o nome do componente. */
export function shaderName(text: string): string {
  const title = text.match(/^\s*(?:\/\/|\/?\*+)\s*["“]([^"”\n]{2,40})["”]/m)?.[1];
  const part = text.match(/export\s+default\s+(?:function\s+)?([A-Z]\w+)/)?.[1] ?? text.match(/export\s+(?:const|function)\s+([A-Z]\w+)/)?.[1];
  return title ?? part?.replace(/([a-z])([A-Z])/g, "$1 $2") ?? "Shader colado";
}

/** Os shaders que existem no texto, do mais provável para o menos. Vazio: o código não traz nenhum. */
export function shadersIn(text: string): string[] {
  const src = text.replace(/\r\n/g, "\n").replace(/^\uFEFF/, "");
  const strings = [...src.matchAll(/`((?:\\[\s\S]|[^`\\])*)`/g)].map((m) => m[1]);
  if (!strings.some(isFragment)) return isFragment(src) && !/\bimport\s.+from\b/.test(src) ? [alone(src.trimStart(), "")] : [];
  // Pedaços encaixados com ${...}: número ou outro trecho de shader.
  const fill = (s: string, depth = 0): string =>
    s.replace(/\$\{\s*([\w$.]+)[^}]*\}/g, (_, name: string) => {
      const id = name.split(".").pop()!;
      const chunk = new RegExp(String.raw`\b${escape(id)}\s*[=:]\s*(?:\/\*[^*]*\*\/\s*)?\x60((?:\\[\s\S]|[^\x60\\])*)\x60`).exec(src);
      if (chunk && depth < 5) return fill(chunk[1], depth + 1);
      const v = lookup(src, id);
      return v ? String(v[0]) : "1.0";
    });
  const js = src.replace(/`(?:\\[\s\S]|[^`\\])*`/g, (s) => (/void\s+main|uniform\s|gl_/.test(s) ? "``" : s));
  const weight = (s: string) => (s.match(/colou?r/gi)?.length ?? 0) - 6 * (s.match(/sampler2D/g)?.length ?? 0) + s.length / 2000;
  return strings.filter(isFragment).map((s) => fill(s).trimStart()).sort((a, b) => weight(b) - weight(a)).map((s) => alone(s, js));
}
