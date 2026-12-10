import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/status-states";
import { formatCurrency } from "@/lib/api";
import type { FinanceSummary } from "@/types/finance.types";

const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4";

export function SectionCards({ summary }: { summary: FinanceSummary }) {
  const cards = [
    {
      title: "Total payments",
      value: formatCurrency(summary.total_payments_amount),
    },
    { title: "Payments made", value: summary.total_payments_count },
    { title: "Invoices", value: summary.invoices_count },
    { title: "Unpaid invoices", value: summary.unpaid_invoices_count },
  ];

  return (
    <div className={GRID}>
      {cards.map((card) => (
        <Card key={card.title} className="gap-2">
          <CardHeader>
            <CardDescription>{card.title}</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {card.value}
            </CardTitle>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}

export function SectionCardsSkeleton() {
  return (
    <div className={GRID}>
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-24 rounded-xl" />
      ))}
    </div>
  );
}
