/** Idioma do canal (Ajustes › Perfis) → código ISO 639-1 usado nas buscas (Wikipedia, Serper, conectores). */
const codes: [prefix: string, code: string][] = [
  ["português", "pt"], ["inglês", "en"], ["espanhol", "es"], ["alemão", "de"], ["árabe", "ar"], ["bengali", "bn"],
  ["búlgaro", "bg"], ["catalão", "ca"], ["chinês", "zh"], ["coreano", "ko"], ["croata", "hr"], ["dinamarquês", "da"],
  ["eslovaco", "sk"], ["esloveno", "sl"], ["estoniano", "et"], ["filipino", "tl"], ["finlandês", "fi"], ["francês", "fr"],
  ["grego", "el"], ["hebraico", "he"], ["hindi", "hi"], ["holandês", "nl"], ["húngaro", "hu"], ["indonésio", "id"],
  ["italiano", "it"], ["japonês", "ja"], ["letão", "lv"], ["lituano", "lt"], ["malaio", "ms"], ["norueguês", "no"],
  ["persa", "fa"], ["polonês", "pl"], ["romeno", "ro"], ["russo", "ru"], ["sérvio", "sr"], ["suaíli", "sw"],
  ["sueco", "sv"], ["tailandês", "th"], ["tâmil", "ta"], ["tcheco", "cs"], ["turco", "tr"], ["ucraniano", "uk"],
  ["urdu", "ur"], ["vietnamita", "vi"], ["english", "en"], ["portuguese", "pt"], ["spanish", "es"],
];

export function languageCode(language: string): string {
  const l = language.trim().toLowerCase();
  return codes.find(([p]) => l.startsWith(p))?.[1] ?? "pt";
}
