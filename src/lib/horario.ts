import type { FaixaHorario } from "./tipos";

// Horário de funcionamento no fuso da loja (America/Maceio, sem horário de verão).
export const FUSO = "America/Maceio";

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export type StatusLoja =
  | { aberta: true; fechaAs: string | null }
  | { aberta: false; abreEm: string | null };

type Agora = { dia: number; minutos: number };

/** Dia da semana e minutos desde 00:00 no fuso da loja. */
export function agoraNoFuso(instante: Date): Agora {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instante);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(valor("weekday"));
  return { dia, minutos: Number(valor("hour")) * 60 + Number(valor("minute")) };
}

function paraMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Faixa que passa da meia-noite ("18:00" a "02:00") continua no dia seguinte. */
function faixaCobre(faixa: FaixaHorario, agora: Agora): boolean {
  const abre = paraMinutos(faixa.abre);
  const fecha = paraMinutos(faixa.fecha);
  if (fecha > abre) return faixa.dia === agora.dia && agora.minutos >= abre && agora.minutos < fecha;
  // Atravessa a meia-noite
  const diaSeguinte = (faixa.dia + 1) % 7;
  return (
    (faixa.dia === agora.dia && agora.minutos >= abre) ||
    (diaSeguinte === agora.dia && agora.minutos < fecha)
  );
}

export function statusDaLoja(
  loja: { horarios: FaixaHorario[]; aberta_manual: boolean | null },
  instante: Date,
): StatusLoja {
  const agora = agoraNoFuso(instante);

  if (loja.aberta_manual === false) return { aberta: false, abreEm: null };

  const faixaAtual = loja.horarios.find((f) => faixaCobre(f, agora));
  if (loja.aberta_manual === true || faixaAtual) {
    return { aberta: true, fechaAs: faixaAtual?.fecha ?? null };
  }

  return { aberta: false, abreEm: proximaAbertura(loja.horarios, agora) };
}

/** "hoje às 18:00", "amanhã às 17:00", "sexta às 18:00" */
function proximaAbertura(horarios: FaixaHorario[], agora: Agora): string | null {
  for (let adiante = 0; adiante < 7; adiante++) {
    const dia = (agora.dia + adiante) % 7;
    const candidatas = horarios
      .filter((f) => f.dia === dia && (adiante > 0 || paraMinutos(f.abre) > agora.minutos))
      .sort((a, b) => paraMinutos(a.abre) - paraMinutos(b.abre));
    if (candidatas.length > 0) {
      const quando = adiante === 0 ? "hoje" : adiante === 1 ? "amanhã" : DIAS[dia];
      return `${quando} às ${candidatas[0].abre}`;
    }
  }
  return null;
}
