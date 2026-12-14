import { detectarFeriadosNaJanela, diferencaDias, formatarDataBR } from './dates-holidays';
import { DadosPlanilha, normalizarTexto } from './google-sheets';
import {
  CafeCalculado,
  FichaTecnicaItem,
  GrupoTorrefacao,
  ResumoCalculoResponse,
} from './types';

export interface ParametrosCalculo {
  semanasGlobais: 1 | 2 | 3;
  margemSegurancaPercent: number;
  semanasPorTorrefacao?: Record<string, 1 | 2 | 3>;
  overridesCafe?: Record<
    string,
    {
      isLoteNovo?: boolean;
      consumoManualSemanalKg?: number;
      emTransitoKg?: number;
    }
  >;
}

function fichaCorrespondeAoCafe(ficha: FichaTecnicaItem, nomeCafePlanilha: string): boolean {
  const alvo = normalizarTexto(nomeCafePlanilha);
  if (!alvo) return false;

  const loteNorm = normalizarTexto(ficha.lote);
  const propNorm = normalizarTexto(ficha.propriedade);
  const propSemPrefixo = propNorm.replace(/^(SITIO|FAZENDA|CHACARA)\s+/, '').trim();

  if (loteNorm && alvo === loteNorm) return true;
  if (propNorm && alvo === propNorm) return true;

  if (
    loteNorm &&
    propSemPrefixo &&
    alvo.includes(loteNorm) &&
    alvo.includes(propSemPrefixo)
  ) {
    return true;
  }

  if (loteNorm.length >= 4 && (alvo.includes(loteNorm) || loteNorm.includes(alvo))) {
    return true;
  }

  if (
    propSemPrefixo.length >= 5 &&
    (alvo.includes(propSemPrefixo) || propSemPrefixo.includes(alvo))
  ) {
    return true;
  }

  return false;
}

function avaliarIdadeTorra(lotes: Array<{ diasDeTorra: number }>): {
  maisAntiga: number | null;
  maisFresca: number | null;
  status: CafeCalculado['statusDescanso'];
  mensagem: string;
} {
  if (lotes.length === 0) {
    return {
      maisAntiga: null,
      maisFresca: null,
      status: 'sem_estoque',
      mensagem: 'Sem estoque físico no momento',
    };
  }

  const dias = lotes.map((l) => l.diasDeTorra);
  const maisAntiga = Math.max(...dias);
  const maisFresca = Math.min(...dias);

  if (maisAntiga < 11) {
    return {
      maisAntiga,
      maisFresca,
      status: 'muito_fresco',
      mensagem: `Torra mais antiga com ${maisAntiga}d (ideal ~15d para espresso/métodos; ótimo para pacotinhos)`,
    };
  }

  if (maisAntiga > 28) {
    return {
      maisAntiga,
      maisFresca,
      status: 'envelhecido',
      mensagem: `Lote antigo com ${maisAntiga}d de torra — priorizar no serviço`,
    };
  }

  return {
    maisAntiga,
    maisFresca,
    status: 'ideal_servico',
    mensagem: `Descanso ideal (${maisAntiga}d para serviço / ${maisFresca}d para pacotinhos)`,
  };
}

export function calcularPedidosSemanais(
  dados: DadosPlanilha,
  params: ParametrosCalculo,
  hoje: Date = new Date()
): ResumoCalculoResponse {
  const feriadosProximos = detectarFeriadosNaJanela(hoje);
  const sugestaoExtraFeriadoPercent = feriadosProximos.length > 0 ? 15 : 0;

  const fichasAtivas = dados.fichasTecnicas.filter((f) => f.ativo);
  const nomesJaUsados = new Set<string>();
  const cafesCalculados: CafeCalculado[] = [];

  for (const ficha of fichasAtivas) {
    const lotesAtivos = dados.estoqueLotes
      .filter((l) => fichaCorrespondeAoCafe(ficha, l.cafe))
      .sort((a, b) => b.diasDeTorra - a.diasDeTorra);

    const saidasDoCafe = dados.saidas.filter((s) => fichaCorrespondeAoCafe(ficha, s.cafe));

    let nomeExibicao =
      lotesAtivos[0]?.cafe ||
      saidasDoCafe[saidasDoCafe.length - 1]?.cafe ||
      ficha.lote ||
      ficha.propriedade;

    if (nomesJaUsados.has(normalizarTexto(nomeExibicao))) {
      const complemento = [ficha.lote, ficha.propriedade].filter(Boolean).join(' — ');
      nomeExibicao = complemento || `${nomeExibicao} (${ficha.rotulo || 'Lote 2'})`;
    }
    nomesJaUsados.add(normalizarTexto(nomeExibicao));

    const cafeNorm = normalizarTexto(nomeExibicao);
    const override = params.overridesCafe?.[cafeNorm] || {};

    const saidas14d = saidasDoCafe.filter(
      (s) => diferencaDias(hoje, s.data) >= 0 && diferencaDias(hoje, s.data) < 14
    );

    const saidasUltimos14DiasKg = saidas14d.reduce((acc, s) => acc + s.quantidadeKg, 0);
    const consumoPorUso14Dias: Record<string, number> = {};
    for (const s of saidas14d) {
      consumoPorUso14Dias[s.uso] = (consumoPorUso14Dias[s.uso] || 0) + s.quantidadeKg;
    }

    const saidas7d = saidasDoCafe.filter(
      (s) => diferencaDias(hoje, s.data) >= 0 && diferencaDias(hoje, s.data) < 7
    );

    const saidasUltimos7DiasKg = saidas7d.reduce((acc, s) => acc + s.quantidadeKg, 0);
    const consumoPorUso7Dias: Record<string, number> = {};
    for (const s of saidas7d) {
      if (s.quantidadeKg > 0) {
        consumoPorUso7Dias[s.uso] = (consumoPorUso7Dias[s.uso] || 0) + s.quantidadeKg;
      }
    }

    const isEspresso = normalizarTexto(ficha.rotulo || '').includes('BEGE');
    const isLoteNovo =
      override.isLoteNovo ?? (saidasUltimos7DiasKg === 0 && saidasUltimos14DiasKg === 0);

    // Ritmo semanal total (maior valor entre últimos 7 dias e média de 14 dias)
    const usarJanela7Dias = saidasUltimos7DiasKg >= saidasUltimos14DiasKg / 2;
    const ritmoSemanalPlanilhaKg = usarJanela7Dias
      ? saidasUltimos7DiasKg
      : saidasUltimos14DiasKg / 2;

    const consumoSemanalBaseKg =
      override.consumoManualSemanalKg !== undefined
        ? override.consumoManualSemanalKg
        : ritmoSemanalPlanilhaKg;

    // Consumo semanal exclusivo de Espresso (para calcular apenas o descanso necessário)
    const espresso7dKg = saidas7d
      .filter((s) => normalizarTexto(s.uso).includes('ESPRESSO'))
      .reduce((acc, s) => acc + s.quantidadeKg, 0);

    const espresso14dSemanalKg =
      saidas14d
        .filter((s) => normalizarTexto(s.uso).includes('ESPRESSO'))
        .reduce((acc, s) => acc + s.quantidadeKg, 0) / 2;

    const espressoSemanalPlanilhaKg = usarJanela7Dias ? espresso7dKg : espresso14dSemanalKg;

    const consumoSemanalEspressoKg =
      override.consumoManualSemanalKg !== undefined
        ? ritmoSemanalPlanilhaKg > 0
          ? override.consumoManualSemanalKg *
            (espressoSemanalPlanilhaKg / ritmoSemanalPlanilhaKg)
          : override.consumoManualSemanalKg
        : espressoSemanalPlanilhaKg;

    const estoqueAtualKg = lotesAtivos.reduce((acc, l) => acc + l.estoqueAtualKg, 0);

    let emTransitoCalculado = 0;
    for (const [chaveTransito, qtd] of Object.entries(dados.emTransitoPorCafe)) {
      if (fichaCorrespondeAoCafe(ficha, chaveTransito)) {
        emTransitoCalculado += qtd;
      }
    }
    const emTransitoKg =
      override.emTransitoKg !== undefined ? override.emTransitoKg : emTransitoCalculado;

    const torraInfo = avaliarIdadeTorra(lotesAtivos);
    const torrefacao = (ficha.torrefacao || 'Sem Torrefação').trim();

    const semanasCobertura =
      params.semanasPorTorrefacao?.[torrefacao] ?? params.semanasGlobais;

    const margemAplicadaPercent = params.margemSegurancaPercent;
    const demandaPeriodo = consumoSemanalBaseKg * semanasCobertura;
    const demandaComMargem = demandaPeriodo * (1 + margemAplicadaPercent / 100);

    // Pulmão mínimo de 1 semana cheia do consumo total (cobre entrega e eventuais atrasos)
    const pulmaoSegurancaKg = consumoSemanalBaseKg * 1.0;

    // Descanso de torra (+1 semana) aplicado APENAS sobre o volume usado em Espresso
    const descansoEspressoKg = isEspresso ? consumoSemanalEspressoKg * 1.0 : 0;

    const reservaEspressoKg = pulmaoSegurancaKg + descansoEspressoKg;
    const reservaLoteNovoKg = isLoteNovo ? consumoSemanalBaseKg * 0.5 : 0;

    const necessidadeBruta =
      demandaComMargem + reservaEspressoKg + reservaLoteNovoKg - estoqueAtualKg - emTransitoKg;

    const sugestaoPedidoKg = Math.max(0, Math.ceil(necessidadeBruta));

    const restamAntesPedidoKg = ficha.restamKg ?? 0;
    const restamAposPedidoKg = Math.max(0, restamAntesPedidoKg - sugestaoPedidoKg);
    const alertaFimLote =
      restamAntesPedidoKg > 0 && restamAposPedidoKg <= consumoSemanalBaseKg * 2;

    const custoKg = ficha.custoKg ?? 0;

    cafesCalculados.push({
      nome: nomeExibicao,
      rotulo: ficha.rotulo || '',
      torrefacao,
      custoKg,
      saidasUltimos14DiasKg,
      consumoSemanalBaseKg,
      consumoPorUso14Dias,
      consumoPorUso7Dias,
      estoqueAtualKg,
      emTransitoKg,
      lotesAtivos,
      torraMaisAntigaDias: torraInfo.maisAntiga,
      torraMaisFrescaDias: torraInfo.maisFresca,
      statusDescanso: torraInfo.status,
      mensagemTorra: torraInfo.mensagem,
      isEspresso,
      isLoteNovo,
      semanasCobertura,
      margemAplicadaPercent,
      reservaEspressoKg,
      reservaLoteNovoKg,
      sugestaoPedidoKg,
      restamAntesPedidoKg,
      restamAposPedidoKg,
      alertaFimLote,
      custoEstimadoPedido: sugestaoPedidoKg * custoKg,
    });
  }

  const mapaGrupos = new Map<string, { nomeExibicao: string; cafes: CafeCalculado[] }>();
  for (const cafe of cafesCalculados) {
    const chaveTorrefacao = normalizarTexto(cafe.torrefacao);
    const existente = mapaGrupos.get(chaveTorrefacao);
    if (existente) {
      existente.cafes.push(cafe);
    } else {
      mapaGrupos.set(chaveTorrefacao, {
        nomeExibicao: cafe.torrefacao,
        cafes: [cafe],
      });
    }
  }

  const grupos: GrupoTorrefacao[] = Array.from(mapaGrupos.values())
    .map(({ nomeExibicao, cafes }) => ({
      torrefacao: nomeExibicao,
      cafes: cafes.sort((a, b) => b.sugestaoPedidoKg - a.sugestaoPedidoKg),
      totalKg: cafes.reduce((acc, c) => acc + c.sugestaoPedidoKg, 0),
      custoTotalEstimado: cafes.reduce((acc, c) => acc + c.custoEstimadoPedido, 0),
    }))
    .sort((a, b) => b.totalKg - a.totalKg);

  return {
    dataReferencia: formatarDataBR(hoje),
    feriadosProximos,
    sugestaoExtraFeriadoPercent,
    grupos,
    totalGeralKg: grupos.reduce((acc, g) => acc + g.totalKg, 0),
    custoGeralEstimado: grupos.reduce((acc, g) => acc + g.custoTotalEstimado, 0),
  };
}
