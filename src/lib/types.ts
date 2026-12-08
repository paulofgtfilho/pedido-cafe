export interface LoteEstoque {
  cafe: string;
  dataTorra: string;
  quantidadeEntradaKg: number;
  saiuKg: number;
  estoqueAtualKg: number;
  diasDeTorra: number;
}

export interface FichaTecnicaItem {
  rotulo: string;
  lote: string;
  propriedade: string;
  torrefacao: string;
  custoKg: number;
  totalPedidoKg: number;
  totalReservadoKg: number;
  restamKg: number;
  ativo: boolean;
}

export interface FeriadoProximo {
  data: string; // DD/MM/YYYY
  nome: string;
  diaSemana: string;
  impacto: 'entrega_atual' | 'proxima_semana';
}

export interface CafeCalculado {
  nome: string;
  rotulo: string;
  torrefacao: string;
  custoKg: number;
  // Histórico dos últimos 14 dias (incluindo "Correção de estoque")
  saidasUltimos14DiasKg: number;
  consumoSemanalBaseKg: number;
  consumoPorUso14Dias: Record<string, number>;
   consumoPorUso7Dias: Record<string, number>;
  // Estoque atual e idade da torra
  estoqueAtualKg: number;
  emTransitoKg: number;
  lotesAtivos: LoteEstoque[];
  torraMaisAntigaDias: number | null;
  torraMaisFrescaDias: number | null;
  statusDescanso: 'ideal_servico' | 'muito_fresco' | 'envelhecido' | 'sem_estoque';
  mensagemTorra: string;
  // Regras operacionais
  isEspresso: boolean;
  isLoteNovo: boolean;
  // Cálculo do pedido (sempre múltiplo de 1 kg)
  semanasCobertura: 1 | 2 | 3;
  margemAplicadaPercent: number;
  reservaEspressoKg: number;
  reservaLoteNovoKg: number;
  sugestaoPedidoKg: number;
  // Espelho do saldo reservado na torrefação (RESTAM)
  restamAntesPedidoKg: number;
  restamAposPedidoKg: number;
  alertaFimLote: boolean;
  custoEstimadoPedido: number;
}

export interface GrupoTorrefacao {
  torrefacao: string;
  cafes: CafeCalculado[];
  totalKg: number;
  custoTotalEstimado: number;
}

export interface ResumoCalculoResponse {
  dataReferencia: string;
  feriadosProximos: FeriadoProximo[];
  sugestaoExtraFeriadoPercent: number;
  grupos: GrupoTorrefacao[];
  totalGeralKg: number;
  custoGeralEstimado: number;
}