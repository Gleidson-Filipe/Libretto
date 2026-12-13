import { useEffect, useRef } from "react";

/**
 * Fundo com shader .glsl importado (WebGL). Aceita o estilo Shadertoy (`mainImage`, iTime,
 * iResolution) e o estilo "puro" (main + u_time, u_resolution).
 */
const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

function wrap(src: string) {
  const header =
    "precision highp float;\nuniform float iTime;uniform vec3 iResolution;uniform float u_time;uniform vec2 u_resolution;\n";
  const clean = src.replace(/^\s*#version[^\n]*\n/, "").replace(/^\s*precision[^\n]*\n/gm, "");
  // O app declara os uniforms; tira as declarações repetidas do arquivo.
  const body = clean.replace(/uniform\s+\w+\s+(iTime|iResolution|u_time|u_resolution)\s*;/g, "");
  if (/void\s+mainImage\s*\(/.test(body)) return `${header}${body}\nvoid main(){mainImage(gl_FragColor,gl_FragCoord.xy);}`;
  return header + body;
}

/** Testa o .glsl antes de usar: se não compilar, o fundo não troca e o botão de importar avisa. */
export function shaderCompiles(code: string): boolean {
  const gl = document.createElement("canvas").getContext("webgl");
  if (!gl) return false;
  const ok = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return !!gl.getShaderParameter(s, gl.COMPILE_STATUS);
  };
  return ok(gl.VERTEX_SHADER, VERT) && ok(gl.FRAGMENT_SHADER, wrap(code));
}

export function ShaderBg({ code }: { code: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl");
    if (!canvas || !gl) return;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "erro no shader");
      return s;
    };
    let frame = 0;
    try {
      const prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, wrap(code)));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "erro ao ligar o shader");
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const u = (n: string) => gl.getUniformLocation(prog, n);
      const [uT, uR, ut, ur] = [u("iTime"), u("iResolution"), u("u_time"), u("u_resolution")];
      const t0 = performance.now();
      const draw = () => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        const t = (performance.now() - t0) / 1000;
        gl.uniform1f(uT, t);
        gl.uniform1f(ut, t);
        gl.uniform3f(uR, w, h, 1);
        gl.uniform2f(ur, w, h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        frame = requestAnimationFrame(draw);
      };
      draw();
    } catch {
      /* já testado em shaderCompiles; se falhar aqui, o canvas fica vazio */
    }
    return () => cancelAnimationFrame(frame);
  }, [code]);

  return <canvas ref={ref} className="ap-bg full ap-imported" />;
}
