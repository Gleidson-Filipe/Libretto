import { useState } from "react";
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { periods, today, type Filters } from "./filters";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const br = (s: string) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "");

/**
 * Pen: "Teste filtros — A" › "Menu de datas". Atalhos à esquerda; à direita, De/Até e o calendário.
 * Clique no dia do começo e depois no do fim; as pontas ficam na tecla cheia e o meio na faixa verde.
 */
export function DatesFilter({ filters, onFilters, value }: { filters: Filters; onFilters: (f: Filters) => void; value: string }) {
  const [open, setOpen] = useState(false);
  const custom = filters.maxDays === -1;
  // Escolha em andamento: começo marcado, esperando o fim.
  const [start, setStart] = useState<string | null>(null);
  const shown = custom ? filters.from || today() : today();
  const [month, setMonth] = useState<[number, number]>([+shown.slice(0, 4), +shown.slice(5, 7) - 1]);
  const [y, m] = month;

  const from = start ?? (custom ? filters.from : "");
  const to = start ? "" : custom ? filters.to || today() : "";
  const first = new Date(y, m, 1).getDay();
  const count = new Date(y, m + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((first + count) / 7) * 7 }, (_, i) => i - first + 1);
  const limit = today();

  const pick = (day: string) => {
    if (day > limit) return;
    if (!start) {
      setStart(day);
      return;
    }
    const [a, b] = day < start ? [day, start] : [start, day];
    setStart(null);
    onFilters({ ...filters, maxDays: -1, from: a, to: b === limit ? "" : b });
  };
  const shift = (d: number) => setMonth(([yy, mm]) => (mm + d < 0 ? [yy - 1, 11] : mm + d > 11 ? [yy + 1, 0] : [yy, mm + d]));

  return (
    <span
      className="choice"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && (setOpen(false), setStart(null))}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <button type="button" className="filter" aria-expanded={open} aria-label={`Datas: ${value}`} onClick={() => setOpen(!open)}>
        <Calendar />
        <span className="f-name">Datas</span>
        <strong>{value}</strong>
        {open ? <ChevronUp /> : <ChevronDown />}
      </button>
      {open && (
        <span className="choice-menu dates-menu" role="dialog" aria-label="Datas">
          <span className="dates-shortcuts">
            {periods.map(([v, text]) => (
              <button
                key={v}
                type="button"
                aria-pressed={!custom && filters.maxDays === v}
                onClick={() => {
                  setStart(null);
                  onFilters({ ...filters, maxDays: Number(v), from: "", to: "" });
                  setOpen(false);
                }}
              >
                {text}
                {!custom && filters.maxDays === v && <Check />}
              </button>
            ))}
          </span>
          <span className="dates-sep" />
          <span className="dates-pick">
            <span className="dates-fields">
              <span>
                <span className="dates-label">De</span>
                <span className={start || !from ? "dates-field on" : "dates-field"}>{br(from) || "Escolha o dia"}</span>
              </span>
              <span>
                <span className="dates-label">Até</span>
                <span className={start ? "dates-field on" : "dates-field"}>{start ? "Escolha o dia" : to === limit || !to ? "Hoje" : br(to)}</span>
              </span>
            </span>
            <span className="dates-month">
              <button type="button" aria-label="Mês anterior" onClick={() => shift(-1)}>
                <ChevronLeft />
              </button>
              <strong>
                {MONTHS[m]} de {y}
              </strong>
              <button type="button" aria-label="Próximo mês" onClick={() => shift(1)}>
                <ChevronRight />
              </button>
            </span>
            <span className="dates-grid" role="grid">
              {WEEK.map((d, i) => (
                <span key={`w${i}`} className="dates-weekday">
                  {d}
                </span>
              ))}
              {cells.map((d, i) => {
                if (d < 1 || d > count) return <span key={`e${i}`} />;
                const day = iso(y, m, d);
                const isFrom = day === from;
                const isTo = !!to && day === to;
                const inside = !!from && !!to && day > from && day < to;
                const col = i % 7;
                const cls = [
                  "dates-day",
                  isFrom || isTo ? "end" : "",
                  isFrom && to && to !== from ? "start-band" : "",
                  isTo && from !== to ? "end-band" : "",
                  inside ? "band" : "",
                  inside && col === 0 ? "row-start" : "",
                  inside && col === 6 ? "row-end" : "",
                ].join(" ");
                return (
                  <button key={day} type="button" className={cls} disabled={day > limit} onClick={() => pick(day)}>
                    <span>{d}</span>
                  </button>
                );
              })}
            </span>
            <span className="dates-note">{start ? "Agora clique no dia do fim." : "Clique no dia do começo e depois no do fim."}</span>
          </span>
        </span>
      )}
    </span>
  );
}
