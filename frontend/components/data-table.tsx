"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState, ErrorState } from "@/components/status-states";
import { formatCurrency, formatDate } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { AppDispatch, RootState } from "@/store";
import { fetchInvoices, fetchPayments } from "@/store/financeSlice";
import type { Invoice, Payment } from "@/types/finance.types";

type DataType = "payments" | "invoices";

const PAGE_SIZE = 10;
const ALL = "all";

const STATUS_OPTIONS: Record<DataType, string[]> = {
  payments: ["completed", "pending", "failed", "refunded"],
  invoices: ["paid", "unpaid", "overdue"],
};

const STATUS_STYLES: Record<string, string> = {
  completed: "bg-emerald-100 text-emerald-800",
  paid: "bg-emerald-100 text-emerald-800",
  pending: "bg-amber-100 text-amber-800",
  unpaid: "bg-amber-100 text-amber-800",
  failed: "bg-red-100 text-red-800",
  overdue: "bg-red-100 text-red-800",
  refunded: "bg-slate-100 text-slate-700",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn("border-transparent capitalize", STATUS_STYLES[status])}
    >
      {status}
    </Badge>
  );
}

const paymentColumns: ColumnDef<Payment>[] = [
  { accessorKey: "reference", header: "Reference" },
  {
    accessorKey: "created_at",
    header: "Date",
    cell: ({ row }) => formatDate(row.original.created_at),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "amount",
    header: () => <div className="text-right">Amount</div>,
    cell: ({ row }) => (
      <div className="text-right tabular-nums">
        {formatCurrency(row.original.amount, row.original.currency)}
      </div>
    ),
  },
];

const invoiceColumns: ColumnDef<Invoice>[] = [
  { accessorKey: "number", header: "Number" },
  {
    accessorKey: "customer",
    header: "Customer",
    cell: ({ row }) => row.original.customer ?? "—",
  },
  {
    accessorKey: "created_at",
    header: "Issued",
    cell: ({ row }) => formatDate(row.original.created_at),
  },
  {
    accessorKey: "due_date",
    header: "Due",
    cell: ({ row }) => formatDate(row.original.due_date),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "amount_due",
    header: () => <div className="text-right">Amount due</div>,
    cell: ({ row }) => (
      <div className="text-right tabular-nums">
        {formatCurrency(row.original.amount_due)}
      </div>
    ),
  },
];

function Grid<T>({
  columns,
  data,
  loading,
}: {
  columns: ColumnDef<T>[];
  data: T[];
  loading: boolean;
}) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  });

  return (
    <div
      className={cn(
        "overflow-x-auto rounded-lg border transition-opacity",
        loading && "opacity-60"
      )}
      aria-busy={loading}
    >
      <Table>
        <TableHeader className="bg-muted/50">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id} colSpan={header.colSpan}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length}>
                {loading ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    Loading…
                  </p>
                ) : (
                  <EmptyState
                    title="No records found"
                    description="Try a different status filter."
                  />
                )}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export default function DataTable() {
  const dispatch = useDispatch<AppDispatch>();
  const [dataType, setDataType] = useState<DataType>("payments");
  const [status, setStatus] = useState<string>(ALL);
  const [page, setPage] = useState(1);

  const [reloadKey, setReloadKey] = useState(0);

  const payments = useSelector((s: RootState) => s.finance.payments);
  const invoices = useSelector((s: RootState) => s.finance.invoices);
  const resource = dataType === "payments" ? payments : invoices;

  useEffect(() => {
    const params = {
      page,
      page_size: PAGE_SIZE,
      status: status === ALL ? undefined : status,
    };
    const request =
      dataType === "payments"
        ? dispatch(fetchPayments(params))
        : dispatch(fetchInvoices(params));
    return () => request.abort();
  }, [dispatch, dataType, status, page, reloadKey]);

  const total = resource.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const loading = resource.status === "loading" || resource.status === "idle";

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <CardTitle>Records</CardTitle>
          <CardDescription>
            Paginated data from the payments and invoices agents.
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={dataType}
            onValueChange={(v) => {
              setDataType(v as DataType);
              setStatus(ALL);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-36" aria-label="Data source">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="payments">Payments</SelectItem>
              <SelectItem value="invoices">Invoices</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-36" aria-label="Status filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {STATUS_OPTIONS[dataType].map((option) => (
                <SelectItem key={option} value={option} className="capitalize">
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {resource.status === "failed" ? (
          <ErrorState
            title={`Could not load ${dataType}`}
            message={resource.error}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        ) : dataType === "payments" ? (
          <Grid
            key="payments"
            columns={paymentColumns}
            data={payments.data?.items ?? []}
            loading={loading}
          />
        ) : (
          <Grid
            key="invoices"
            columns={invoiceColumns}
            data={invoices.data?.items ?? []}
            loading={loading}
          />
        )}

        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="text-muted-foreground">
            {total} {total === 1 ? "record" : "records"}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p - 1)}
              disabled={page <= 1 || loading}
            >
              Previous
            </Button>
            <span className="tabular-nums">
              Page {page} of {pageCount}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= pageCount || loading}
            >
              Next
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
