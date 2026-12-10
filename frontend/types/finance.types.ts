export interface PaginatedResponse<T> {
  total: number;
  page: number;
  page_size: number;
  items: T[];
}

export type PaymentStatus = "completed" | "failed" | "refunded" | "pending";
export type InvoiceStatus = "paid" | "unpaid" | "overdue";

export interface Payment {
  id: number;
  amount: number;
  currency: string;
  status: PaymentStatus;
  created_at: string; // YYYY-MM-DD
  reference: string;
}

export interface Invoice {
  id: number;
  number: string;
  amount_due: number;
  due_date: string; // YYYY-MM-DD
  status: InvoiceStatus;
  created_at: string; // YYYY-MM-DD
  customer: string | null;
}

export interface FinanceSummary {
  total_payments_amount: number;
  total_payments_count: number;
  unpaid_invoices_count: number;
  invoices_count: number;
  /** Totals keyed by month ("YYYY-MM"). */
  monthly_payments: Record<string, number>;
  monthly_invoices: Record<string, number>;
}

export interface ListParams {
  page: number;
  page_size: number;
  status?: string;
}
