import { google } from 'googleapis';
import { diferencaDias, formatarDataBR, parseDataBR } from './dates-holidays';
import { FichaTecnicaItem, LoteEstoque } from './types';

function formatarPrivateKey(rawKey: string): string {
  let key = rawKey.trim();
  if (key.endsWith(',')) {
    key = key.slice(0, -1).trim();
  }
  key = key.replace(/^["']+|["']+$/g, '');
  return key.replace(/\\n/g, '\n').replace(/\r\n/g, '\n').trim();
}

function getSheetsClient() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.replace(/^["']+|["']+$/g, '').trim();
  const rawPrivateKey = process.env.GOOGLE_PRIVATE_KEY;

  if (!clientEmail || !rawPrivateKey) {
    throw new Error('Credenciais do Google Sheets não configuradas no .env.local');
  }

  const privateKey = formatarPrivateKey(rawPrivateKey);

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  return google.sheets({ version: 'v4', auth });
}

export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

function parseNumeroBR(valor: string | undefined | null): number {
  if (!valor) return 0;
  const limpo = String(valor)
    .replace(/R\$/gi, '')
    .replace(/kg/gi, '')
    .replace(/\s+/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const num = Number(limpo);
  return Number.isFinite(num) ? num : 0;
}

export interface RegistroSaida {
  data: Date;
  cafe: string;
  quantidadeKg: number;
  uso: string;
}

export interface DadosPlanilha {
  saidas: RegistroSaida[];
  estoqueLotes: LoteEstoque[];
  fichasTecnicas: FichaTecnicaItem[];
  emTransitoPorCafe: Record<string, number>;
}

export async function carregarDadosPlanilha(): Promise<DadosPlanilha> {
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
  if (!spreadsheetId) {
    throw new Error('GOOGLE_SPREADSHEET_ID não definido no .env.local');
  }

  const sheets = getSheetsClient();

  const res = await sheets.spreadsheets.values.batchGet({
    spreadsheetId,
    ranges: [
      'ENTRADA CAFE!A2:D',
      'SAIDA CAFE!A2:G',
      'ESTOQUE!A2:G',
      'FICHA TECNICA!A2:T',
    ],
  });

  const [entradasRows, saidasRows, estoqueRows, fichaRows] = (res.data.valueRanges || []).map(
    (r) => r.values || []
  );

  // 1. Parse SAIDA CAFE (inclui "Correção de estoque" como uso real)
  const saidas: RegistroSaida[] = [];
  for (const row of saidasRows) {
    const data = parseDataBR(row[0]);
    const cafe = (row[1] || '').trim();
    const quantidadeKg = parseNumeroBR(row[2]);
    const uso = (row[3] || 'Outros').trim();
    if (data && cafe && quantidadeKg > 0) {
      saidas.push({ data, cafe, quantidadeKg, uso });
    }
  }

  // 2. Parse ESTOQUE (lotes individuais e idade da torra)
  const hoje = new Date();
  const estoqueLotes: LoteEstoque[] = [];
  for (const row of estoqueRows) {
    const cafe = (row[0] || '').trim();
    const dataTorra = (row[1] || '').trim();
    const quantidadeEntradaKg = parseNumeroBR(row[2]);
    const saiuKg = parseNumeroBR(row[3]);
    const estoqueAtualKg = parseNumeroBR(row[4]);
    const dataTorraObj = parseDataBR(dataTorra);
    const diasDeTorra = dataTorraObj
      ? Math.max(0, diferencaDias(hoje, dataTorraObj))
      : parseNumeroBR(row[5]);

    if (cafe && estoqueAtualKg > 0) {
      estoqueLotes.push({
        cafe,
        dataTorra,
        quantidadeEntradaKg,
        saiuKg,
        estoqueAtualKg,
        diasDeTorra,
      });
    }
  }

  // 3. Parse FICHA TECNICA (inclui Coluna T = ATIVO)
  const fichasTecnicas: FichaTecnicaItem[] = [];
  for (const row of fichaRows) {
    const rotulo = (row[1] || '').trim();
    const lote = (row[2] || '').trim();
    const propriedade = (row[3] || '').trim();
    const torrefacao = (row[12] || 'Sem Torrefação').trim();
    const custoKg = parseNumeroBR(row[13]);
    const totalPedidoKg = parseNumeroBR(row[14]);
    const totalReservadoKg = parseNumeroBR(row[15]);
    const restamKg = parseNumeroBR(row[16]);
    const ativo = String(row[19] || '').trim().toUpperCase() === 'TRUE';

    if (lote || propriedade) {
      fichasTecnicas.push({
        rotulo,
        lote,
        propriedade,
        torrefacao,
        custoKg,
        totalPedidoKg,
        totalReservadoKg,
        restamKg,
        ativo,
      });
    }
  }

  // 4. Lê aba opcional PEDIDOS REALIZADOS para detectar pedidos ainda em trânsito
  const emTransitoPorCafe: Record<string, number> = {};
  try {
    const pedidosRes = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'PEDIDOS REALIZADOS!A2:E',
    });
    const pedidosRows = pedidosRes.data.values || [];

    const ultimaEntradaPorCafe: Record<string, Date> = {};
    for (const row of entradasRows) {
      const dataEntrada = parseDataBR(row[0]);
      const cafeNorm = normalizarTexto(row[1] || '');
      if (dataEntrada && cafeNorm) {
        if (!ultimaEntradaPorCafe[cafeNorm] || dataEntrada > ultimaEntradaPorCafe[cafeNorm]) {
          ultimaEntradaPorCafe[cafeNorm] = dataEntrada;
        }
      }
    }

    for (const row of pedidosRows) {
      const dataPedido = parseDataBR(row[0]);
      const cafe = (row[1] || '').trim();
      const qtdKg = parseNumeroBR(row[3]);
      if (!dataPedido || !cafe || qtdKg <= 0) continue;

      const diasDesdePedido = diferencaDias(hoje, dataPedido);
      const cafeNorm = normalizarTexto(cafe);
      const ultimaEntrada = ultimaEntradaPorCafe[cafeNorm];
      const jaEntrou = ultimaEntrada && ultimaEntrada >= dataPedido;

      if (diasDesdePedido >= 0 && diasDesdePedido <= 8 && !jaEntrou) {
        emTransitoPorCafe[cafeNorm] = (emTransitoPorCafe[cafeNorm] || 0) + qtdKg;
      }
    }
  } catch {
    // Aba PEDIDOS REALIZADOS ainda não existe
  }

  return { saidas, estoqueLotes, fichasTecnicas, emTransitoPorCafe };
}

export async function registrarPedidoNaPlanilha(
  itens: Array<{ cafe: string; torrefacao: string; quantidadeKg: number; custoTotal: number }>
) {
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
  if (!spreadsheetId) throw new Error('GOOGLE_SPREADSHEET_ID não definido');

  const sheets = getSheetsClient();
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existeAba = meta.data.sheets?.some(
    (s) => s.properties?.title === 'PEDIDOS REALIZADOS'
  );

  if (!existeAba) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [{ addSheet: { properties: { title: 'PEDIDOS REALIZADOS' } } }],
      },
    });

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: 'PEDIDOS REALIZADOS!A1:E1',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [['DATA PEDIDO', 'CAFÉ', 'TORREFAÇÃO', 'QUANTIDADE (kg)', 'CUSTO ESTIMADO']],
      },
    });
  }

  const hojeStr = formatarDataBR(new Date());
  const linhas = itens
    .filter((i) => i.quantidadeKg > 0)
    .map((i) => [hojeStr, i.cafe, i.torrefacao, i.quantidadeKg, i.custoTotal]);

  if (linhas.length === 0) return;

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: 'PEDIDOS REALIZADOS!A:E',
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: linhas },
  });
}