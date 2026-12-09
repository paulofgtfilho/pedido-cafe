"use client";

import { useState } from "react";
import { Calculator, ChevronDown } from "lucide-react";

export function CalculationInfo() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="w-full rounded-xl border bg-card text-card-foreground shadow-sm">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-muted/50"
      >
        <span className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-muted-foreground" />
          <span>Como o cálculo do pedido é feito?</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="space-y-3 border-t px-4 py-4 text-sm text-muted-foreground">
          <p className="rounded-lg bg-muted/50 px-3 py-2 font-mono text-xs text-foreground">
            Pedido (kg) = ⌈ (Consumo Semanal × Semanas × (1 + Margem%)) + Reservas − Estoque − Em Trânsito ⌉
          </p>

          <ol className="list-decimal space-y-2 pl-5">
            <li>
              <strong className="text-foreground">Consumo semanal base (janela de 14 dias):</strong>{" "}
              Soma todas as saídas dos últimos 14 dias na planilha e divide por 2 (ou usa o valor manual, se preenchido). O bloco <em>Uso (7d)</em> no card serve apenas como leitura rápida da última semana.
            </li>
            <li>
              <strong className="text-foreground">Cobertura, margem e feriados:</strong>{" "}
              Multiplica o consumo semanal pelas semanas de cobertura da torrefação (1, 2 ou 3 semanas) e aplica a margem de segurança configurada. Quando há feriado próximo na janela, o sistema sugere <strong>+15%</strong> extras.
            </li>
            <li>
              <strong className="text-foreground">Reserva de descanso Espresso (+100% / +1 semana):</strong>{" "}
              Cafés com rótulo{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">
                BEGE
              </code>{" "}
              recebem automaticamente a tag <strong>espresso</strong> e somam <strong>+1 semana inteira</strong> de consumo para garantir o descanso ideal da torra (~15 dias).
            </li>
            <li>
              <strong className="text-foreground">Reserva de Lote Novo (+50% / +0,5 semana):</strong>{" "}
              Cafés sem saída registrada nos últimos 14 dias (ou marcados manualmente como lote novo) ganham <strong>+0,5 semana</strong> de reserva sobre o consumo informado.
            </li>
            <li>
              <strong className="text-foreground">Abatimento, arredondamento e alerta de fim de lote:</strong>{" "}
              Subtrai o estoque físico atual e o volume já em trânsito, arredondando sempre para cima em quilos inteiros (<code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">Math.ceil</code>). Se o saldo restante na torrefação após o pedido ficar igual ou menor que <strong>2 semanas</strong> de consumo, o alerta de fim de lote é ativado.
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
