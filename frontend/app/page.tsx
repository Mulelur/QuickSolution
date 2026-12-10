"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { MonthlyChart } from "@/components/chart-area";
import DataTable from "@/components/data-table";
import {
  SectionCards,
  SectionCardsSkeleton,
} from "@/components/section-cards";
import { ErrorState, Skeleton } from "@/components/status-states";
import type { RootState, AppDispatch } from "@/store";
import { fetchFinanceSummary } from "@/store/financeSlice";

export default function DashboardPage() {
  const dispatch = useDispatch<AppDispatch>();
  const summary = useSelector((s: RootState) => s.finance.summary);

  useEffect(() => {
    const request = dispatch(fetchFinanceSummary());
    return () => request.abort();
  }, [dispatch]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Payments and invoices aggregated from the data agents.
        </p>
      </div>

      {summary.status === "failed" ? (
        <ErrorState
          title="Could not load the summary"
          message={summary.error}
          onRetry={() => dispatch(fetchFinanceSummary())}
        />
      ) : summary.data ? (
        <>
          <SectionCards summary={summary.data} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <MonthlyChart
              id="payments"
              title="Payments by month"
              description="Total payment amounts, last six months"
              data={summary.data.monthly_payments}
              label="Payments"
              color="var(--chart-1)"
            />
            <MonthlyChart
              id="invoices"
              title="Invoiced by month"
              description="Total invoice amounts issued, last six months"
              data={summary.data.monthly_invoices}
              label="Invoiced"
              color="var(--chart-2)"
            />
          </div>
        </>
      ) : (
        <>
          <SectionCardsSkeleton />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Skeleton className="h-[360px] rounded-xl" />
            <Skeleton className="h-[360px] rounded-xl" />
          </div>
        </>
      )}

      <DataTable />
    </div>
  );
}
