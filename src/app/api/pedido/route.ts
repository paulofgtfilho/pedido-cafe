import { NextRequest, NextResponse } from 'next/server';
import {
  carregarDadosPlanilha,
  registrarPedidoNaPlanilha,
} from '@/lib/google-sheets';
import { calcularPedidosSemanais, ParametrosCalculo } from '@/lib/order-calculator';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const senhaConfigurada = process.env.APP_PASSWORD;
    if (senhaConfigurada && body.password !== senhaConfigurada) {
      return NextResponse.json({ error: 'Senha incorreta' }, { status: 401 });
    }

    if (body.action === 'registrar') {
      await registrarPedidoNaPlanilha(body.itens || []);
      return NextResponse.json({ ok: true });
    }

    const params: ParametrosCalculo = {
      semanasGlobais: body.semanasGlobais || 1,
      margemSegurancaPercent: body.margemSegurancaPercent ?? 20,
      semanasPorTorrefacao: body.semanasPorTorrefacao || {},
      overridesCafe: body.overridesCafe || {},
    };

    const dados = await carregarDadosPlanilha();
    const resultado = calcularPedidosSemanais(dados, params);

    return NextResponse.json(resultado);
  } catch (error) {
    const mensagem =
      error instanceof Error ? error.message : 'Erro ao processar planilha';
    return NextResponse.json({ error: mensagem }, { status: 500 });
  }
}