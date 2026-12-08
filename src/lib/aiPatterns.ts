/** Detector local de escrita de IA em PT-BR (SPEC §4.9). */
const patterns: { name: string; re: RegExp }[] = [
  { name: "“não é X, é Y”", re: /\bn[ãa]o (é|se trata|são|era)\b[^.!?]{0,80}[.,;:—]\s*(é|mas sim|e sim|são|era)\b/i },
  { name: "“não é sobre X, é sobre Y”", re: /\bn[ãa]o é sobre\b/i },
  { name: "“mais do que X, é Y”", re: /\bmais do que\b[^.!?]{0,60},\s*(é|trata-se)\b/i },
  { name: "abertura genérica", re: /\b(no mundo (atual|de hoje)|em um mundo onde|nos dias de hoje|vamos mergulhar|prepare-se para)\b/i },
  { name: "fecho de efeito", re: /\b(no fim das contas|a verdade é que|e é aí que|o resultado\?)/i },
  { name: "jargão de IA", re: /\b(desbloque\w+|potencializ\w+|jornada transformadora|divisor de águas|game.?changer)\b/i },
];

export function findPattern(text: string): string | null {
  return patterns.find((p) => p.re.test(text))?.name ?? null;
}
