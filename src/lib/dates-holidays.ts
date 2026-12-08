import { FeriadoProximo } from './types';

const DIAS_SEMANA = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export function parseDataBR(valor: string | undefined | null): Date | null {
  if (!valor) return null;
  const apenasData = valor.trim().split(' ')[0];
  const partes = apenasData.split('/');
  if (partes.length !== 3) return null;

  const dia = Number(partes[0]);
  const mes = Number(partes[1]);
  const ano = Number(partes[2]);
  if (!dia || !mes || !ano || ano < 2000) return null;

  const data = new Date(ano, mes - 1, dia, 12, 0, 0);
  return Number.isNaN(data.getTime()) ? null : data;
}

export function formatarDataBR(data: Date): string {
  const d = String(data.getDate()).padStart(2, '0');
  const m = String(data.getMonth() + 1).padStart(2, '0');
  const y = data.getFullYear();
  return `${d}/${m}/${y}`;
}

export function diferencaDias(maisRecente: Date, maisAntiga: Date): number {
  const a = new Date(maisRecente.getFullYear(), maisRecente.getMonth(), maisRecente.getDate(), 12);
  const b = new Date(maisAntiga.getFullYear(), maisAntiga.getMonth(), maisAntiga.getDate(), 12);
  return Math.round((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
}

function calcularPascoa(ano: number): Date {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia, 12, 0, 0);
}

function adicionarDias(base: Date, dias: number): Date {
  const copia = new Date(base.getTime());
  copia.setDate(copia.getDate() + dias);
  return copia;
}

function listarFeriadosAno(ano: number): Array<{ data: Date; nome: string }> {
  const pascoa = calcularPascoa(ano);
  return [
    { data: new Date(ano, 0, 1, 12), nome: 'Confraternização Universal' },
    { data: new Date(ano, 0, 25, 12), nome: 'Aniversário de São Paulo' },
    { data: adicionarDias(pascoa, -47), nome: 'Carnaval' },
    { data: adicionarDias(pascoa, -2), nome: 'Sexta-feira Santa' },
    { data: new Date(ano, 3, 21, 12), nome: 'Tiradentes' },
    { data: new Date(ano, 4, 1, 12), nome: 'Dia do Trabalho' },
    { data: adicionarDias(pascoa, 60), nome: 'Corpus Christi' },
    { data: new Date(ano, 6, 9, 12), nome: 'Revolução Constitucionalista (SP)' },
    { data: new Date(ano, 8, 7, 12), nome: 'Independência do Brasil' },
    { data: new Date(ano, 9, 12, 12), nome: 'Nossa Senhora Aparecida' },
    { data: new Date(ano, 10, 2, 12), nome: 'Finados' },
    { data: new Date(ano, 10, 15, 12), nome: 'Proclamação da República' },
    { data: new Date(ano, 10, 20, 12), nome: 'Consciência Negra' },
    { data: new Date(ano, 11, 25, 12), nome: 'Natal' },
  ];
}

export function detectarFeriadosNaJanela(referencia: Date = new Date()): FeriadoProximo[] {
  const anos = [referencia.getFullYear(), referencia.getFullYear() + 1];
  const todosFeriados = anos.flatMap(listarFeriadosAno);
  const encontrados: FeriadoProximo[] = [];

  for (const feriado of todosFeriados) {
    const dias = diferencaDias(feriado.data, referencia);
    if (dias >= 0 && dias <= 14) {
      encontrados.push({
        data: formatarDataBR(feriado.data),
        nome: feriado.nome,
        diaSemana: DIAS_SEMANA[feriado.data.getDay()],
        impacto: dias <= 5 ? 'entrega_atual' : 'proxima_semana',
      });
    }
  }

  return encontrados;
}