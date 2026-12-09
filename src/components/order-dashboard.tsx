'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Lock,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ResumoCalculoResponse } from '@/lib/types';
import { CafeOverride, RoasterCard } from './roaster-card';
import { CalculationInfo } from "@/components/calculation-info";

function normalizarChaveCafe(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

export function OrderDashboard() {
  const [password, setPassword] = useState('');
  const [autenticado, setAutenticado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const [pedidoRegistradoMsg, setPedidoRegistradoMsg] = useState('');
  const [erro, setErro] = useState('');

  const [margemSegurancaPercent, setMargemSegurancaPercent] = useState<number>(20);
  const [feriadoAplicado, setFeriadoAplicado] = useState(false);
  const [semanasPorTorrefacao, setSemanasPorTorrefacao] = useState<Record<string, 1 | 2 | 3>>({});
  const [overridesPorNome, setOverridesPorNome] = useState<Record<string, CafeOverride>>({});
  const [quantidadesEditadas, setQuantidadesEditadas] = useState<Record<string, number>>({});
  const [copiadoGeral, setCopiadoGeral] = useState(false);

  const [dados, setDados] = useState<ResumoCalculoResponse | null>(null);

  useEffect(() => {
    const salva = localStorage.getItem('pedido_cafe_pwd');
    if (salva) {
      setPassword(salva);
      setAutenticado(true);
    }
  }, []);

  const buscarCalculo = useCallback(
    async (senhaAtual: string) => {
      if (!senhaAtual) return;
      setCarregando(true);
      setErro('');

      const overridesNormalizados: Record<string, CafeOverride> = {};
      for (const [nome, ov] of Object.entries(overridesPorNome)) {
        overridesNormalizados[normalizarChaveCafe(nome)] = ov;
      }

      try {
        const res = await fetch('/api/pedido', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            password: senhaAtual,
            semanasGlobais: 1,
            margemSegurancaPercent,
            semanasPorTorrefacao,
            overridesCafe: overridesNormalizados,
          }),
        });

        const json = await res.json();
        if (!res.ok) {
          if (res.status === 401) {
            setAutenticado(false);
            localStorage.removeItem('pedido_cafe_pwd');
          }
          throw new Error(json.error || 'Falha ao carregar dados');
        }

        localStorage.setItem('pedido_cafe_pwd', senhaAtual);
        setAutenticado(true);
        setDados(json);
      } catch (err) {
        setErro(err instanceof Error ? err.message : 'Erro inesperado');
      } finally {
        setCarregando(false);
      }
    },
    [margemSegurancaPercent, semanasPorTorrefacao, overridesPorNome]
  );

  useEffect(() => {
    if (autenticado && password) {
      buscarCalculo(password);
    }
  }, [autenticado, password, buscarCalculo]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    buscarCalculo(password.trim());
  };

  const handleUpdateOverride = (cafeNome: string, patch: Partial<CafeOverride>) => {
    setOverridesPorNome((prev) => ({
      ...prev,
      [cafeNome]: { ...(prev[cafeNome] || {}), ...patch },
    }));
  };

  const handleAplicarFolgaFeriado = () => {
    if (!dados) return;
    if (!feriadoAplicado) {
      setMargemSegurancaPercent((m) => m + dados.sugestaoExtraFeriadoPercent);
      setFeriadoAplicado(true);
    } else {
      setMargemSegurancaPercent((m) => Math.max(0, m - dados.sugestaoExtraFeriadoPercent));
      setFeriadoAplicado(false);
    }
  };

  const totalGeralKg =
    dados?.grupos.reduce(
      (acc, g) =>
        acc +
        g.cafes.reduce(
          (soma, c) => soma + (quantidadesEditadas[c.nome] ?? c.sugestaoPedidoKg),
          0
        ),
      0
    ) ?? 0;

  const custoGeralEstimado =
    dados?.grupos.reduce(
      (acc, g) =>
        acc +
        g.cafes.reduce(
          (soma, c) =>
            soma + (quantidadesEditadas[c.nome] ?? c.sugestaoPedidoKg) * c.custoKg,
          0
        ),
      0
    ) ?? 0;

  const handleCopiarTodos = async () => {
    if (!dados) return;
    const blocos: string[] = [`*Resumo Pedidos de Café — ${dados.dataReferencia}*`, ''];  for (const g of dados.grupos) { const itens = g.cafes.filter( (c) => (quantidadesEditadas[c.nome] ?? c.sugestaoPedidoKg) > 0 ); if (itens.length === 0) continue;  blocos.push(`*${g.torrefacao}*`);
      for (const c of itens) {
        const qtd = quantidadesEditadas[c.nome] ?? c.sugestaoPedidoKg;
        blocos.push(`- *${c.nome}*:${qtd} kg`);
      }
      blocos.push('');
    }

    blocos.push(`*Total Geral: ${totalGeralKg} kg*`);
    await navigator.clipboard.writeText(blocos.join('\n'));
    setCopiadoGeral(true);
    setTimeout(() => setCopiadoGeral(false), 2000);
  };

  const handleRegistrarPedido = async () => {
    if (!dados) return;
    const itensParaSalvar = dados.grupos.flatMap((g) =>
      g.cafes
        .map((c) => {
          const qtd = quantidadesEditadas[c.nome] ?? c.sugestaoPedidoKg;
          return {
            cafe: c.nome,
            torrefacao: g.torrefacao,
            quantidadeKg: qtd,
            custoTotal: qtd * c.custoKg,
          };
        })
        .filter((i) => i.quantidadeKg > 0)
    );

    if (itensParaSalvar.length === 0) {
      setErro('Não há itens com quantidade maior que 0 kg para registrar.');
      return;
    }

    setRegistrando(true);
    setErro('');
    setPedidoRegistradoMsg('');

    try {
      const res = await fetch('/api/pedido', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'registrar',
          password,
          itens: itensParaSalvar,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao registrar pedido');

      setPedidoRegistradoMsg(
        'Pedido gravado na aba PEDIDOS REALIZADOS! Os kg já constam como Em Trânsito.'
      );
      setQuantidadesEditadas({});
      await buscarCalculo(password);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar na planilha');
    } finally {
      setRegistrando(false);
    }
  };

  if (!autenticado) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <div className="flex w-full justify-center bg-black py-3">
          <img
            src="/kof-logo.svg"
            alt="king of the fork"
            className="h-6 w-auto brightness-0 invert"
          />
        </div>
        <div className="flex flex-1 items-center justify-center p-4">
          <Card className="w-full max-w-sm border-black shadow-none">
            <CardHeader>
              <CardTitle className="font-heading text-lg font-bold tracking-tight uppercase">
                PEDIDO SEMANAL DE CAFÉ
              </CardTitle>
              <CardDescription className="text-xs text-neutral-600">
                Digite a senha configurada para conectar com a planilha ESTOQUE CAFE.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="pwd" className="text-xs font-medium uppercase tracking-wider">
                    Senha de acesso
                  </Label>
                  <Input
                    id="pwd"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="border-black focus-visible:ring-0"
                  />
                </div>
                {erro && <p className="text-xs font-medium text-[#dd7774]">{erro}</p>}
                <Button
                  type="submit"
                  className="w-full gap-2 bg-black text-white hover:bg-neutral-800"
                  disabled={carregando}
                >
                  <Lock className="h-4 w-4" />
                  {carregando ? 'Conectando...' : 'Entrar'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-24">
     {/* Barra superior estilo Adbar KOF */}
      <div className="w-full bg-black px-4 py-2.5 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between text-xs">
          <img
            src="/kof-logo.svg"
            alt="king of the fork"
            className="h-6 w-auto brightness-0 invert"
          />
          <span className="text-white/80">
            {dados ? `atualizado em ${dados.dataReferencia}` : 'sincronizando planilha...'}
          </span>
        </div>
      </div>  <div className="mx-auto max-w-5xl space-y-5 px-4 py-6"> {/* Cabeçalho */} <div className="flex flex-col gap-3 border-b border-black pb-4 sm:flex-row sm:items-end sm:justify-between"> <div> <h1 className="font-heading text-2xl font-bold tracking-tight uppercase"> PEDIDO SEMANAL DE CAFÉ </h1> <p className="mt-0.5 text-xs text-neutral-600"> Base: média das últimas 2 semanas (incluindo correções de estoque) </p> </div>  <div className="flex items-center gap-2"> <Button type="button" variant="outline" size="sm" className="gap-1.5 border-black text-xs hover:bg-black hover:text-white" onClick={() => buscarCalculo(password)} disabled={carregando} > <RefreshCw className={`h-3.5 w-3.5 ${carregando ? 'animate-spin' : ''}`} />
              Atualizar Planilha
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs text-neutral-600 hover:bg-neutral-100 hover:text-black"
              onClick={() => {
                localStorage.removeItem('pedido_cafe_pwd');
                setAutenticado(false);
                setDados(null);
              }}
            >
              Sair
            </Button>
          </div>
        </div>

        {/* Alerta de Feriado */}
        {dados && dados.feriadosProximos.length > 0 && (
          <Alert className="border-black bg-[#dc8f38]/15 text-black">
            <Calendar className="h-4 w-4 text-black" />
            <AlertTitle className="font-heading text-sm font-semibold">
              Feriado detectado na janela de torra/entrega (Qua–Sex)
            </AlertTitle>
            <AlertDescription className="mt-1 flex flex-col gap-2 text-black sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs">
                {dados.feriadosProximos.map((f, i) => (
                  <div key={i}>
                    • <strong>{f.nome}</strong> ({f.data} — {f.diaSemana})
                  </div>
                ))}
              </div>
              <Button
                type="button"
                size="sm"
                variant={feriadoAplicado ? 'outline' : 'default'}
                className="shrink-0 border-black text-xs"
                onClick={handleAplicarFolgaFeriado}
              >
                {feriadoAplicado
                  ? `Folga aplicada (+${dados.sugestaoExtraFeriadoPercent}\%)` : `Adicionar +${dados.sugestaoExtraFeriadoPercent}% de folga`}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Controle Global de Margem */}
        <Card className="border-black/25 bg-[#f6f6f6] shadow-none">
          <CardContent className="p-4">
            <div className="space-y-1.5">
              <Label className="font-heading text-[11px] font-semibold uppercase tracking-wider text-neutral-700">
                Margem de Segurança Geral (%)
              </Label>
              <div className="flex flex-wrap items-center gap-1.5">
                {[15, 20, 30, 35].map((pct) => (
                  <Button
                    key={pct}
                    type="button"
                    size="sm"
                    variant={margemSegurancaPercent === pct ? 'default' : 'outline'}
                    className={
                      margemSegurancaPercent === pct
                        ? 'bg-black text-white'
                        : 'border-black/30 bg-white text-black hover:border-black'
                    }
                    onClick={() => {
                      setMargemSegurancaPercent(pct);
                      setFeriadoAplicado(false);
                    }}
                  >
                    {pct}%
                  </Button>
                ))}
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={margemSegurancaPercent}
                    onChange={(e) =>
                      setMargemSegurancaPercent(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="h-8 w-16 border-black/30 bg-white text-center text-xs font-semibold"
                  />
                  <span className="text-xs text-neutral-600">%</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {erro && (
          <Alert className="border-[#dd7774] bg-[#dd7774]/15 text-black">
            <AlertTriangle className="h-4 w-4 text-black" />
            <AlertTitle className="font-heading font-semibold">Atenção</AlertTitle>
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        )}

        {pedidoRegistradoMsg && (
          <Alert className="border-[#4bb98c] bg-[#4bb98c]/15 text-black">
            <CheckCircle2 className="h-4 w-4 text-black" />
            <AlertTitle className="font-heading font-semibold">Pedido Registrado</AlertTitle>
            <AlertDescription>{pedidoRegistradoMsg}</AlertDescription>
          </Alert>
        )}
<CalculationInfo />
        {/* Lista de Cards por Torrefação */}
        {carregando && !dados ? (
          <div className="py-16 text-center text-sm text-neutral-600">
            Lendo planilha ESTOQUE CAFE e calculando sugestão...
          </div>
        ) : (
          <div className="space-y-10">
            {dados?.grupos.map((grupo) => (
              <RoasterCard
                key={grupo.torrefacao}
                grupo={grupo}
                semanasTorrefacao={semanasPorTorrefacao[grupo.torrefacao] ?? 1}
                onChangeSemanasTorrefacao={(sem) =>
                  setSemanasPorTorrefacao((prev) => ({
                    ...prev,
                    [grupo.torrefacao]: sem,
                  }))
                }
                quantidadesEditadas={quantidadesEditadas}
                onChangeQuantidade={(cafeNome, novaQtd) =>
                  setQuantidadesEditadas((prev) => ({
                    ...prev,
                    [cafeNome]: novaQtd,
                  }))
                }
                overridesCafe={overridesPorNome}
                onUpdateOverride={handleUpdateOverride}
                dataReferencia={dados.dataReferencia}
              />
            ))}
          </div>
        )}
      </div>

      {/* Barra Fixa Inferior */}
      {dados && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black bg-white">
          <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div>
                <span className="text-xs uppercase tracking-wider text-neutral-600">
                  Total Geral:{' '}
                </span>
                <Badge className="ml-1 bg-black font-heading text-sm font-bold text-white">
                  {totalGeralKg} kg
                </Badge>
              </div>
              {custoGeralEstimado > 0 && (
                <span className="text-xs font-medium text-neutral-600">
                  Estimativa:{' '}
                  {custoGeralEstimado.toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  })}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1 gap-1.5 border-black text-xs hover:bg-neutral-100 sm:flex-initial"
                onClick={handleCopiarTodos}
              >
                {copiadoGeral ? (
                  <>
                    <Check className="h-4 w-4 text-[#4bb98c]" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copiar Todos
                  </>
                )}
              </Button>

              <Button
                type="button"
                size="sm"
                className="flex-1 gap-1.5 bg-black text-xs text-white hover:bg-neutral-800 sm:flex-initial"
                onClick={handleRegistrarPedido}
                disabled={registrando || totalGeralKg === 0}
              >
                <ShoppingBag className="h-4 w-4" />
                {registrando ? 'Salvando...' : 'Registrar Pedido'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}