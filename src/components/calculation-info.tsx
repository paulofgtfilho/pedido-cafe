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
            Pedido (kg) = ⌈ (Consumo Semanal × Semanas × (1 + Margem%)) + Pulmão + Descanso Espresso − Estoque − Em Trânsito ⌉
          </p>

          <ol className="list-decimal space-y-2 pl-5">
            <li>
              <strong className="text-foreground">Consumo semanal base:</strong>{" "}
              Considera o maior valor entre o uso real dos <strong>últimos 7 dias</strong> e a média semanal dos <strong>últimos 14 dias</strong> (ou o valor manual, se informado), evitando queda na sugestão quando o giro acelera.
            </li>
            <li>
                 <strong className="text-foreground">Cobertura, margem extra e feriados:</strong>{" "}
                 Multiplica o consumo semanal pelas semanas de cobertura da torrefação (1, 2 ou 3 semanas). A margem extra começa em <strong>0%</strong> por padrão e pode ser ajustada manualmente; em semanas com feriado próximo, o sistema sugere <strong>+15%</strong>.
            </li>
            <li>
              <strong className="text-foreground">Pulmão de segurança (+1 semana total):</strong>{" "}
              Soma <strong>+1 semana inteira</strong> do consumo total para garantir estoque mínimo até a próxima entrega chegar e absorver eventuais atrasos de torra ou transporte.
            </li>
            <li>
              <strong className="text-foreground">Descanso Espresso (+1 semana apenas sobre o uso em Espresso):</strong>{" "}
              Cafés com rótulo{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">
                BEGE
              </code>{" "}
              ganham a tag <strong>espresso</strong> e somam <strong>+1 semana</strong> extra calculada exclusivamente sobre o volume consumido em <em>Espresso</em> (não inclui pacotinhos nem coados), garantindo o descanso ideal (~15d). Lotes novos sem histórico somam <strong>+0,5 semana</strong>.
            </li>
            <li>
              <strong className="text-foreground">Abatimento, arredondamento e fim de lote:</strong>{" "}
              Subtrai o estoque físico atual e o volume em trânsito, arredondando para cima em quilos inteiros (<code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">Math.ceil</code>). Alerta fim de lote se o saldo restante na torrefação ficar menor ou igual a <strong>2 semanas</strong>.
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
