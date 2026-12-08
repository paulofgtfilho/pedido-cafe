'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Info,
  Minus,
  Package,
  Plus,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CafeCalculado, GrupoTorrefacao } from '@/lib/types';

export interface CafeOverride {
  isLoteNovo?: boolean;
  consumoManualSemanalKg?: number;
  emTransitoKg?: number;
}

interface RoasterCardProps {
  grupo: GrupoTorrefacao;
  semanasTorrefacao: 1 | 2 | 3;
  onChangeSemanasTorrefacao: (semanas: 1 | 2 | 3) => void;
  quantidadesEditadas: Record<string, number>;
  onChangeQuantidade: (cafeNome: string, novaQtd: number) => void;
  overridesCafe: Record<string, CafeOverride>;
  onUpdateOverride: (cafeNome: string, patch: Partial<CafeOverride>) => void;
  dataReferencia: string;
}

function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarKg(valor: number): string {
  return Number.isInteger(valor) ? `${valor} kg` : `${valor.toFixed(1).replace('.', ',')} kg`;
}

function normalizarTexto(texto: string): string {
  return (texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

function isRotuloBege(rotulo: string): boolean {
  return normalizarTexto(rotulo).includes('BEGE');
}

function formatarNomeUso(uso: string): string {
  const norm = normalizarTexto(uso);
  if (norm === 'PACOTINHOS' || norm === 'PACOTINHO') return 'Pacotinhos';
  if (norm === 'ESPRESSO') return 'Espresso';
  if (norm === 'METODOS' || norm === 'METODO') return 'Métodos';
  if (norm.includes('CORRECAO')) return 'Correção de estoque';

  const limpo = (uso || '').trim();
  if (!limpo) return 'Outros';
  return limpo.charAt(0).toUpperCase() + limpo.slice(1).toLowerCase();
}

function getClasseFundoRotulo(rotulo: string): string {
  const norm = normalizarTexto(rotulo);

  if (norm.includes('VERDE')) {
    return 'bg-emerald-100/85 border-l-4 border-l-emerald-700';
  }
  if (norm.includes('AZUL')) {
    return 'bg-sky-100/85 border-l-4 border-l-sky-700';
  }
  if (norm.includes('ROSA')) {
    return 'bg-rose-100/85 border-l-4 border-l-rose-600';
  }
  if (norm.includes('BEGE')) {
    return 'bg-[#EFE6D5] border-l-4 border-l-[#9C825E]';
  }
  if (norm.includes('PRETO')) {
    return 'bg-zinc-200/90 border-l-4 border-l-black';
  }
  if (norm.includes('AMARELO')) {
    return 'bg-amber-100/85 border-l-4 border-l-amber-600';
  }
  if (norm.includes('LARANJA')) {
    return 'bg-orange-100/85 border-l-4 border-l-orange-600';
  }
  if (norm.includes('VERMELHO')) {
    return 'bg-red-100/85 border-l-4 border-l-red-700';
  }
  if (norm.includes('ROXO') || norm.includes('LILAS')) {
    return 'bg-purple-100/85 border-l-4 border-l-purple-700';
  }

  return 'bg-white';
}

export function RoasterCard({
  grupo,
  semanasTorrefacao,
  onChangeSemanasTorrefacao,
  quantidadesEditadas,
  onChangeQuantidade,
  overridesCafe,
  onUpdateOverride,
  dataReferencia,
}: RoasterCardProps) {
  const [copiado, setCopiado] = useState(false);

  const getQtdFinal = (cafe: CafeCalculado): number => {
    const editado = quantidadesEditadas[cafe.nome];
    return Number(editado !== undefined ? editado : cafe.sugestaoPedidoKg) || 0;
  };

  const itensComPedido = grupo.cafes.filter((c) => getQtdFinal(c) > 0);
  const totalKgGrupo = grupo.cafes.reduce((acc, c) => acc + getQtdFinal(c), 0);
  const custoTotalGrupo = grupo.cafes.reduce(
    (acc, c) => acc + getQtdFinal(c) * c.custoKg,
    0
  );

  const copiarPedidoWhatsApp = async () => {
    const linhasItens =
      itensComPedido.length > 0
        ? itensComPedido.map((c) => `- *${c.nome}*: ${getQtdFinal(c)} kg`)
        : ['- Sem necessidade de pedido nesta semana'];

    const texto = [
      `*Pedido de Café — ${dataReferencia}*`,
      `Torrefação: *${grupo.torrefacao}*`,
      '',
      ...linhasItens,
      '',
      `*Total: ${totalKgGrupo} kg*`,
    ].join('\n');

    await navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <Card className="border-[3px] border-black shadow-none">
      <CardHeader className="bg-black py-4 text-white">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="font-heading text-lg font-bold tracking-tight text-white uppercase">
                {grupo.torrefacao}
              </CardTitle>
              <Badge className="bg-white font-heading font-semibold text-black hover:bg-white">
                {totalKgGrupo} kg
              </Badge>
              {custoTotalGrupo > 0 && (
                <span className="text-xs text-white/75">
                  ({formatarMoeda(custoTotalGrupo)})
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-white/75">
              Cobertura desta torrefação: {semanasTorrefacao}{' '}
              {semanasTorrefacao === 1 ? 'semana' : 'semanas (recesso)'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center border border-white/35 bg-black p-0.5">
              {([1, 2, 3] as const).map((sem) => (
                <Button
                  key={sem}
                  type="button"
                  size="sm"
                  variant={semanasTorrefacao === sem ? 'default' : 'ghost'}
                  className={`h-7 px-2.5 text-xs ${
                    semanasTorrefacao === sem
                      ? 'bg-white font-semibold text-black hover:bg-white/90'
                      : 'text-white hover:bg-white/15 hover:text-white'
                  }`}
                  onClick={() => onChangeSemanasTorrefacao(sem)}
                >
                  {sem} sem
                </Button>
              ))}
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 border-white bg-black text-xs text-white hover:bg-white hover:text-black"
              onClick={copiarPedidoWhatsApp}
            >
              {copiado ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#4bb98c]" />
                  Copiado!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar WhatsApp ({itensComPedido.length}{' '}
                  {itensComPedido.length === 1 ? 'café' : 'cafés'})
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="divide-y divide-black/25 p-0">
        {grupo.cafes.map((cafe) => {
          const qtdFinal = getQtdFinal(cafe);
          const restamAposAtual = Math.max(0, cafe.restamAntesPedidoKg - qtdFinal);
          const alertaFimLoteAtual =
            cafe.restamAntesPedidoKg > 0 &&
            restamAposAtual <= Math.max(2, cafe.consumoSemanalBaseKg * 2);

          const override = overridesCafe[cafe.nome] || {};

          const mapaUsos7Dias = new Map<string, number>();
          for (const [uso, kg] of Object.entries(cafe.consumoPorUso7Dias || {})) {
            if (kg <= 0) continue;
            const label = formatarNomeUso(uso);
            mapaUsos7Dias.set(label, (mapaUsos7Dias.get(label) || 0) + kg);
          }
         const usos7Dias = Array.from(mapaUsos7Dias.entries()).map(([label, kg]) => ({
            label,
            kg,
          }));
          const totalUsos7DiasKg = usos7Dias.reduce((acc, item) => acc + item.kg, 0);

          const classeFundo = getClasseFundoRotulo(cafe.rotulo);
          const isEspresso = isRotuloBege(cafe.rotulo);

          return (
            <div
              key={cafe.nome}
              className={`p-4 transition-colors sm:p-5 ${classeFundo}`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-base font-bold">{cafe.nome}</span>
                    {isEspresso && (
                      <Badge className="bg-black font-heading text-[11px] font-semibold tracking-wider text-white lowercase hover:bg-black">
                        espresso
                      </Badge>
                    )}
                    {cafe.custoKg > 0 && (
                      <span className="text-xs text-neutral-700">
                        {formatarMoeda(cafe.custoKg)}/kg
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={cafe.isLoteNovo ? 'secondary' : 'outline'}
                      className={`h-7 gap-1 text-xs ${
                        cafe.isLoteNovo
                          ? 'border border-black bg-white font-semibold text-black'
                          : 'border-black/30 bg-white/90 text-black hover:border-black'
                      }`}
                      onClick={() =>
                        onUpdateOverride(cafe.nome, { isLoteNovo: !cafe.isLoteNovo })
                      }
                    >
                      <Sparkles className="h-3 w-3" />
                      {cafe.isLoteNovo ? 'Lote Novo (folga extra)' : 'Marcar Lote Novo'}
                    </Button>

                    <span
                      tabIndex={0}
                      aria-label="Legenda do botão Lote Novo"
                      className="group relative inline-flex cursor-help items-center text-neutral-700 hover:text-black focus:outline-none"
                    >
                      <Info className="h-4 w-4" />

                      <span
                        role="tooltip"
                        className="pointer-events-none invisible absolute top-full left-0 z-30 mt-2 w-72 border-2 border-black bg-black p-2.5 text-left text-[11px] font-normal leading-snug text-white opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100"
                      >
                        <span className="mb-1.5 block font-heading text-[10px] font-semibold tracking-wider text-white/75 uppercase">
                          Lote Novo (folga extra)
                        </span>
                        <span className="flex flex-col gap-1.5">
                          <span>
                            <strong className="font-semibold text-white">1. Meta manual:</strong>{' '}
                            libera o campo <em>Meta/sem (kg)</em> para estimar o consumo antes de ter 14 dias de histórico.
                          </span>
                          <span>
                            <strong className="font-semibold text-white">2. Folga extra (+50%):</strong>{' '}
                            adiciona metade de 1 semana a mais para abastecer a prateleira no lançamento.
                          </span>
                          <span className="border-t border-white/20 pt-1 text-[10px] text-white/75">
                            Liga sozinho quando há 0 kg de saída nos últimos 14 dias. Clique no botão para ativar ou desativar manualmente.
                          </span>
                        </span>
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 border-black/30 bg-white hover:border-black"
                      onClick={() => onChangeQuantidade(cafe.nome, Math.max(0, qtdFinal - 1))}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>

                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={qtdFinal}
                      onChange={(e) => {
                        const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                        onChangeQuantidade(cafe.nome, val);
                      }}
                      className="h-9 w-16 border-black/30 bg-white text-center font-heading text-base font-bold"
                    />

                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 border-black/30 bg-white hover:border-black"
                      onClick={() => onChangeQuantidade(cafe.nome, qtdFinal + 1)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-5">
                <div className="border border-black/20 bg-white/95 p-2.5">
                  <div className="font-medium text-neutral-600">
                    Consumo médio (14d)
                  </div>
                  <div className="mt-1 font-heading text-sm font-bold">
                    {formatarKg(cafe.consumoSemanalBaseKg)}/sem
                  </div>
                  <div className="mt-0.5 text-[11px] text-neutral-600">
                    Total 14d: {formatarKg(cafe.saidasUltimos14DiasKg)}
                  </div>

                  {cafe.isLoteNovo && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <Label className="text-[11px] whitespace-nowrap">Meta/sem (kg):</Label>
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        placeholder="Ex: 8"
                        value={override.consumoManualSemanalKg ?? ''}
                        onChange={(e) =>
                          onUpdateOverride(cafe.nome, {
                            consumoManualSemanalKg:
                              e.target.value === '' ? undefined : Number(e.target.value),
                          })
                        }
                        className="h-7 w-16 border-black/30 bg-white text-xs"
                      />
                    </div>
                  )}
                </div>

                <div className="border border-black/20 bg-white/95 p-2.5">
                  <div className="font-medium text-neutral-600">
                    Uso (últimos 7 dias)
                  </div>
                  {usos7Dias.length > 0 ? (
                    <div className="mt-1.5 space-y-0.5 text-[11px]">
                      {usos7Dias.map((item) => (
                        <div key={item.label} className="flex justify-between text-neutral-700">
                          <span>{item.label}:</span>
                          <span className="font-semibold text-black">
                            {formatarKg(item.kg)}
                          </span>
                        </div>
                      ))}

                      <div className="mt-1.5 flex justify-between border-t border-black/15 pt-1 font-heading text-[11px] font-bold text-black">
                        <span>Total:</span>
                        <span>{formatarKg(totalUsos7DiasKg)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1.5 text-[11px] text-neutral-600">
                      Sem saídas nos últimos 7 dias
                    </div>
                  )}
                </div>

                <div className="border border-black/20 bg-white/95 p-2.5">
                  <div className="flex items-center justify-between font-medium text-neutral-600">
                    <span>Estoque físico</span>
                    <Package className="h-3.5 w-3.5" />
                  </div>
                  <div className="mt-1 font-heading text-sm font-bold">
                    {formatarKg(cafe.estoqueAtualKg)}
                  </div>
                  <div className="mt-1 space-y-0.5 text-[11px]">
                    {cafe.lotesAtivos.map((l, idx) => (
                      <div key={idx} className="flex justify-between text-neutral-600">
                        <span>Torra {l.dataTorra}:</span>
                        <span className="font-medium text-black">
                          {formatarKg(l.estoqueAtualKg)} ({l.diasDeTorra}d)
                        </span>
                      </div>
                    ))}
                  </div>
                  <div
                    className={`mt-1.5 flex items-start gap-1 text-[11px] font-medium ${
                      cafe.statusDescanso === 'ideal_servico'
                        ? 'text-emerald-800'
                        : cafe.statusDescanso === 'muito_fresco'
                        ? 'text-amber-800'
                        : 'text-red-800'
                    }`}
                  >
                    <span
                      tabIndex={0}
                      aria-label="Legenda de descanso de torra"
                      className="group relative mt-0.5 inline-flex shrink-0 cursor-help focus:outline-none"
                    >
                      <Info className="h-3.5 w-3.5" />

                      <span
                        role="tooltip"
                        className="pointer-events-none invisible absolute bottom-full left-0 z-30 mb-2 w-64 border-2 border-black bg-black p-2.5 text-left text-[11px] font-normal leading-snug text-white opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100"
                      >
                        <span className="mb-1.5 block font-heading text-[10px] font-semibold tracking-wider text-white/75 uppercase">
                          Descanso da torra
                        </span>
                        <span className="flex flex-col gap-1.5">
                          <span className="flex items-start gap-1.5">
                            <span className="mt-1 h-2 w-2 shrink-0 bg-amber-400" />
                            <span>
                              <strong className="font-semibold text-amber-300">Muito fresco:</strong>{' '}
                              bom para pacotinho; ainda descansando para espresso.
                            </span>
                          </span>
                          <span className="flex items-start gap-1.5">
                            <span className="mt-1 h-2 w-2 shrink-0 bg-emerald-400" />
                            <span>
                              <strong className="font-semibold text-emerald-300">
                                Ideal para serviço (~15d):
                              </strong>{' '}
                              no ponto para moinho e barra.
                            </span>
                          </span>
                          <span className="flex items-start gap-1.5">
                            <span className="mt-1 h-2 w-2 shrink-0 bg-red-400" />
                            <span>
                              <strong className="font-semibold text-red-300">Lote antigo:</strong>{' '}
                              priorizar giro antes de pedir mais.
                            </span>
                          </span>
                        </span>
                      </span>
                    </span>

                    <span>{cafe.mensagemTorra}</span>
                  </div>
                </div>

                <div className="border border-black/20 bg-white/95 p-2.5">
                  <div className="font-medium text-neutral-600">
                    Em trânsito (não chegou)
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={override.emTransitoKg ?? cafe.emTransitoKg}
                      onChange={(e) =>
                        onUpdateOverride(cafe.nome, {
                          emTransitoKg: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        })
                      }
                      className="h-7 w-20 border-black/30 bg-white text-xs font-semibold"
                    />
                    <span className="text-neutral-600">kg</span>
                  </div>
                  <div className="mt-1 text-[11px] text-neutral-600">
                    Abatido automaticamente do pedido desta semana.
                  </div>
                </div>

                <div
                  className={`border p-2.5 ${
                    alertaFimLoteAtual
                      ? 'border-black bg-[#dc8f38]/25'
                      : 'border-black/20 bg-white/95'
                  }`}
                >
                  <div className="flex items-center justify-between font-medium text-neutral-600">
                    <span>Espelho na torrefação</span>
                    {alertaFimLoteAtual && (
                      <AlertTriangle className="h-3.5 w-3.5 text-black" />
                    )}
                  </div>

                  {cafe.restamAntesPedidoKg > 0 ? (
                    <>
                      <div className="mt-1 font-heading text-sm font-bold">
                        Restam: {formatarKg(restamAposAtual)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-neutral-600">
                        Saldo antes do pedido: {formatarKg(cafe.restamAntesPedidoKg)}
                      </div>
                      {alertaFimLoteAtual && (
                        <div className="mt-1 text-[11px] font-semibold text-black">
                          Atenção: lote chegando ao fim! Hora de provar/reservar próximo café.
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="mt-1 text-[11px] text-neutral-600">
                      Sem saldo reservado cadastrado na Ficha Técnica.
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}