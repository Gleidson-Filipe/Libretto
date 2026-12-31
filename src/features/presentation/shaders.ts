import type { BackgroundId } from "./data";
import { mix, readable, type BgRule, type Style } from "./deck";

/**
 * Fundos da biblioteca, desenhados na placa de vídeo na tela inteira. Formato Shadertoy: só `iTime` e `iResolution`,
 * como os importados. Cada um sai de três cores, então serve nas próprias ou nas da apresentação.
 */
const rgb = (hex: string) => `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)).join(",")})`;

const TOOLS = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+17.;a*=.5;}return v;}
float grain(vec2 c){return hash(c+floor(mod(iTime,60.)*12.)*7.13)-.5;}
bool small(){return iResolution.y<300.;}
`;

/** Letras de 5×5; o último ponto fica vazio para o número caber exato num float. */
const glyphs = ["..... ..... ..... ..#.. .....", "..... ..#.. ..... ..#.. .....", "..... ..... .###. ..... .....", "..... ..#.. .###. ..#.. .....", "..... .###. ..... .###. .....", "..... #.#.# .###. #.#.# .....", "##..# ##.#. ..#.. .#.## #..#.", ".#.#. ##### .#.#. ##### .#.#.", ".###. #.#.# #.### #.... .###."]
  .map((g) => [...g.replace(/ /g, "")].reduce((n, ch, i) => n + (ch === "#" ? 2 ** i : 0), 0));

/** Cores já escritas em GLSL: escura, média, clara, as duas do meio do caminho e a fresta do mosaico. */
type Inks = Record<"d" | "m" | "l" | "lm" | "md" | "g", string>;
const draw: Partial<Record<BackgroundId, (k: Inks) => string>> = {
  granulado: ({ d, m, l, lm, md }) => `${TOOLS}
void mainImage(out vec4 o,in vec2 c){
  vec2 uv=c/iResolution.xy;float t=iTime*.16;
  float fold=floor(uv.x*(small()?14.:26.));
  float y=1.-uv.y+.34*(noise(vec2(uv.x*2.1+t,t*.8))-.5)+.13*(noise(vec2(fold*.7,t*1.4))-.5);
  vec3 k=mix(${l},${lm},smoothstep(-.24,-.04,y));
  k=mix(k,${m},smoothstep(.04,.34,y));
  k=mix(k,${md},smoothstep(.36,.7,y));
  k=mix(k,${d},smoothstep(.68,1.02,y));
  o=vec4(k+grain(c)*.13,1.);
}`,
  faixas: ({ d, l }) => `${TOOLS}
void mainImage(out vec4 o,in vec2 c){
  vec2 uv=c/iResolution.xy;float t=iTime*.35;
  float x=uv.x*(small()?8.:14.);float id=floor(x),f=fract(x);
  float mid=.5+.34*sin(id*.62-t)+.12*sin(id*1.7+t*.6);
  float glow=exp(-pow((uv.y-mid)*2.5,2.));
  float side=mix(1.,.35,f)*smoothstep(0.,.04,f);
  vec3 k=mix(${d},${l},glow*side*.85);
  o=vec4(k+grain(c)*.05,1.);
}`,
  persianas: ({ d, l }) => `${TOOLS}
void mainImage(out vec4 o,in vec2 c){
  vec2 uv=c/iResolution.xy;float t=iTime*.3;
  float f=fract(uv.x*(small()?20.:52.));
  float light=.5+.5*sin(uv.x*4.2-t+1.6*noise(vec2(uv.x*1.5,uv.y*1.2+t*.5)));
  light*=.65+.35*noise(vec2(uv.y*2.-t*.4,3.));
  float slat=smoothstep(0.,.22,f)*mix(1.,.42,f);
  vec3 k=mix(${d},${l},light)*(.25+.75*slat);
  o=vec4(k+grain(c)*.04,1.);
}`,
  brilho: ({ d, m, l }) => `${TOOLS}
void mainImage(out vec4 o,in vec2 c){
  vec2 uv=c/iResolution.xy;float t=iTime*.28;
  vec2 p=(uv-vec2(.5+.16*sin(t*.8),-.08+.05*sin(t)))*vec2(iResolution.x/iResolution.y*.62,1.);
  float d=length(p)+.3*(fbm(uv*vec2(2.6,1.8)+vec2(t*.5,-t*.4))-.5);
  vec3 k=mix(${l},${m},smoothstep(.05,.5,d));
  k=mix(k,${d},smoothstep(.42,1.12,d));
  o=vec4(k+grain(c)*.05,1.);
}`,
  ascii: ({ d, l }) => `${TOOLS}
void mainImage(out vec4 o,in vec2 c){
  float unit=small()?2.:max(2.,floor(iResolution.y/400.));
  vec2 cell=vec2(6.,8.)*unit;vec2 id=floor(c/cell);vec2 q=floor(mod(c,cell)/unit);
  float t=iTime*.22;vec2 p=id*cell/iResolution.y*(small()?1.7:2.4);
  float w=fbm(p+vec2(t*.6,-t));float v=fbm(p*1.3+w*2.2+vec2(-t*.5,t*.3));
  v=clamp((v-.26)*2.1,0.,.999);
  float pick=floor(v*10.)-1.;float n=0.;
  ${glyphs.map((n, i) => `if(pick==${i}.)n=${n}.;`).join("")}
  float on=0.;float row=5.-q.y;
  if(q.x<5.&&row>=0.&&row<5.)on=mod(floor(n/exp2(q.x+row*5.)),2.);
  o=vec4(mix(${d},${l},on*(.16+.62*v*v)),1.);
}`,
  mosaico: ({ d, m, l, g }) => `${TOOLS}
void mainImage(out vec4 o,in vec2 c){
  float s=iResolution.y/(small()?7.:16.);vec2 id=floor(c/s),f=fract(c/s);float t=iTime*.3;
  float v=.62*noise(id*.33+vec2(t,-t*.6))+.38*noise(id*1.9+t*.7);
  vec3 k=mix(${d},${m},smoothstep(.25,.52,v));
  k=mix(k,${l},smoothstep(.55,.78,v));
  float gap=1.5/s;float in_=step(gap,f.x)*step(gap,f.y);
  k*=.93+.07*(f.x+f.y);
  o=vec4(mix(${g},k,in_),1.);
}`,
  aurora: ({ d, m, l }) => `${TOOLS}
void mainImage(out vec4 o,in vec2 c){
  vec2 uv=c/iResolution.xy;float t=iTime*.22;vec3 k=${d};
  for(int i=0;i<4;i++){float n=float(i);
    float y=.34+.15*n+.13*sin(uv.x*(2.+n*.7)+t*(1.+n*.23)+n*2.)+.1*(noise(vec2(uv.x*3.+n*9.,t*.8))-.5);
    float veil=exp(-pow((uv.y-y)*(uv.y>y?4.5:11.),2.))*(.45+.55*noise(vec2(uv.x*9.+n*31.,t*1.6)));
    k=mix(k,mix(${m},${l},n/3.),veil*.6);}
  o=vec4(k+grain(c)*.05,1.);
}`,
  ondas: ({ d, m, l }) => `${TOOLS}
void mainImage(out vec4 o,in vec2 c){
  vec2 uv=c/iResolution.xy;float t=iTime*.3;vec3 k=${d};
  float px=1.4/iResolution.y;
  for(int i=0;i<26;i++){float n=float(i)/25.;
    float y=.5+(n-.5)*(.34+.3*sin(uv.x*2.+t*.5))+.17*sin(uv.x*3.4+t+n*2.6)+.06*sin(uv.x*8.-t*1.3+n*5.);
    float line=1.-smoothstep(px*.4,px*2.,abs(uv.y-y));
    k=mix(k,mix(${m},${l},n),line*(.25+.6*sin(n*3.1416)));}
  o=vec4(k,1.);
}`,
  relevo: ({ d, m, l }) => `${TOOLS}
float land(vec2 p,float t){return fbm(p+vec2(t,-t*.6)+.5*fbm(p*.7-t));}
void mainImage(out vec4 o,in vec2 c){
  float z=(small()?1.6:2.2)/iResolution.y;vec2 p=c*z;float t=iTime*.07,n=small()?12.:20.;
  float h=land(p,t);float s=h*n;
  // Largura pela inclinação: a linha tem a mesma espessura no plano e na encosta.
  float slope=length(vec2(land(p+vec2(z,0.),t)-h,land(p+vec2(0.,z),t)-h))*n;
  float far=(.5-abs(fract(s)-.5))/max(slope,.0015);
  float bold=step(mod(floor(s+.5),5.),.5);
  float line=1.-smoothstep(.5+.5*bold,1.5+.7*bold,far);
  vec3 k=mix(${d},${m},smoothstep(.25,.8,h)*.4);
  o=vec4(mix(k,${l},line*(.3+.4*bold)),1.);
}`,
  estrelas: ({ d, m, l }) => `${TOOLS}
void mainImage(out vec4 o,in vec2 c){
  vec2 uv=(c-.5*iResolution.xy)/iResolution.y;float t=iTime*.05;
  vec3 k=mix(${d},${m},.26*fbm(uv*1.8+t)*(1.-smoothstep(.1,1.1,length(uv))));
  for(int i=0;i<5;i++){float z=fract(float(i)*.2+t);float size=mix(16.,2.,z);
    vec2 q=uv*size+float(i)*17.3;vec2 id=floor(q),f=fract(q)-.5;float r=hash(id);
    vec2 at=(vec2(r,hash(id+3.7))-.5)*.7;
    float dot_=(1.-smoothstep(0.,.055,length(f-at)))*step(.55,r);
    k=mix(k,${l},dot_*smoothstep(0.,.25,z)*(1.-smoothstep(.75,1.,z))*(.6+.4*sin(iTime*.8+r*40.)));}
  o=vec4(k,1.);
}`,
  bolhas: ({ d, m, l }) => `${TOOLS}
void mainImage(out vec4 o,in vec2 c){
  vec2 p=(c-.5*iResolution.xy)/iResolution.y;float t=iTime*.24;float v=0.;
  for(int i=0;i<7;i++){float n=float(i);
    vec2 q=vec2(sin(t*(.6+n*.11)+n*2.4)*.82,cos(t*(.5+n*.13)+n*1.7)*.42);
    float r=.11+.05*sin(n*3.);v+=r*r/(dot(p-q,p-q)+.004);}
  vec3 k=mix(${d},mix(${d},${m},.45),smoothstep(.1,.8,v));
  k=mix(k,${m},smoothstep(.85,1.,v));k=mix(k,${l},smoothstep(1.1,3.6,v));
  o=vec4(k+grain(c)*.05,1.);
}`,
};
/** Escura, média, clara e o quanto a média pesa no conjunto. */
const inks: Partial<Record<BackgroundId, [string, string, string, number]>> = {
  granulado: ["#0b0a09", "#e0620f", "#fcefd6", 0.60],
  faixas: ["#0d2a1c", "#4f8f6b", "#8cc9a2", 0.30],
  persianas: ["#062120", "#107270", "#1aa09c", 0.45],
  brilho: ["#05060a", "#1d4fd8", "#7aa2ff", 0.50],
  ascii: ["#07110b", "#2a8f50", "#46d17a", 0.20],
  mosaico: ["#2c3a26", "#6b7444", "#c9b866", 0.70],
  aurora: ["#080b1c", "#5b3fd6", "#4fe0b0", 0.35],
  ondas: ["#14081a", "#c2338a", "#ffb36b", 0.15],
  relevo: ["#171310", "#8a5a34", "#e9cfa4", 0.25],
  estrelas: ["#070914", "#3a4fa0", "#eef2ff", 0.15],
  bolhas: ["#160a22", "#b3286b", "#ff9a5c", 0.45],
};

/** O código do fundo e a cor média dele, à qual letra solta e linhas se ajustam. */
export function shaderOf(rule: Pick<BgRule, "bg" | "tint">, s: Style): { code: string; tone: string } | undefined {
  const make = draw[rule.bg];
  const own = inks[rule.bg];
  if (!make || !own) return;
  const [d, m, l] = rule.tint ? [s.bg, s.accent, mix(s.accent, readable(s.bg), 0.45)] : own;
  return {
    code: make({ d: rgb(d), m: rgb(m), l: rgb(l), lm: rgb(mix(l, m, 0.4)), md: rgb(mix(m, d, 0.62)), g: rgb(mix(d, "#000000", 0.45)) }),
    tone: mix(d, m, own[3]),
  };
}
