"use client";

import { useState } from "react";
import { Calculator, ChevronDown } from "lucide-react";

export function CalculationInfo() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-xl border bg-card text-card-foreground shadow-sm">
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
          <p className="font-medium text-foreground">
            Fórmula base: (Consumo Diário × Dias de Cobertura × Margem) − Estoque Atual
          </p>

          <ol className="list-decimal space-y-2 pl-5">
            <li>
              <strong className="text-foreground">Ritmo de consumo (últimos 7 dias):</strong>{" "}
              O sistema soma o consumo registrado na planilha nos últimos 7 dias e divide por 7 para obter a média diária de cada café.
            </li>
            <li>
              <strong className="text-foreground">Dias de cobertura e feriados:</strong>{" "}
              Calcula quantos dias o estoque precisa cobrir até a próxima entrega da torrefação, considerando dias de funcionamento e feriados no calendário.
            </li>
            <li>
              <strong className="text-foreground">Margem de segurança:</strong>{" "}
              Aplica um percentual extra sobre a demanda prevista para absorver picos de movimento acima da média da semana anterior.
            </li>
            <li>
              <strong className="text-foreground">Abatimento e arredondamento:</strong>{" "}
              Subtrai o estoque atual contado na loja e arredonda a necessidade líquida para pacotes fechados ou múltiplos de peso da torrefação.
            </li>
            <li>
              <strong className="text-foreground">Tag automática (Espresso):</strong>{" "}
              Cafés cadastrados com rótulo bege recebem automaticamente a tag{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">
                espresso
              </code>{" "}
              para facilitar a conferência por perfil de extração.
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
