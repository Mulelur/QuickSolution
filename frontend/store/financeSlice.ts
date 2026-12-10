import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiFetch, toQuery } from "@/lib/api";
import type {
  FinanceSummary,
  Invoice,
  ListParams,
  PaginatedResponse,
  Payment,
} from "@/types/finance.types";

export type RequestStatus = "idle" | "loading" | "succeeded" | "failed";

interface Resource<T> {
  data: T | null;
  status: RequestStatus;
  error?: string;
  /** Id of the latest request, so out-of-order responses are ignored. */
  requestId?: string;
}

interface FinanceState {
  payments: Resource<PaginatedResponse<Payment>>;
  invoices: Resource<PaginatedResponse<Invoice>>;
  summary: Resource<FinanceSummary>;
}

const emptyResource = { data: null, status: "idle" as const };

const initialState: FinanceState = {
  payments: { ...emptyResource },
  invoices: { ...emptyResource },
  summary: { ...emptyResource },
};

export const fetchPayments = createAsyncThunk(
  "finance/fetchPayments",
  (params: ListParams) =>
    apiFetch<PaginatedResponse<Payment>>(`/payments${toQuery({ ...params })}`)
);

export const fetchInvoices = createAsyncThunk(
  "finance/fetchInvoices",
  (params: ListParams) =>
    apiFetch<PaginatedResponse<Invoice>>(`/invoices${toQuery({ ...params })}`)
);

export const fetchFinanceSummary = createAsyncThunk("finance/fetchSummary", () =>
  apiFetch<FinanceSummary>("/summary")
);

function markLoading(resource: Resource<unknown>, requestId: string) {
  resource.status = "loading";
  resource.error = undefined;
  resource.requestId = requestId;
}

function markFailed(
  resource: Resource<unknown>,
  requestId: string,
  message: string | undefined
) {
  if (resource.requestId !== requestId) return;
  resource.status = "failed";
  resource.error = message ?? "Something went wrong";
}

const financeSlice = createSlice({
  name: "finance",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Payments
      .addCase(fetchPayments.pending, (state, action) => {
        markLoading(state.payments, action.meta.requestId);
      })
      .addCase(fetchPayments.fulfilled, (state, action) => {
        if (state.payments.requestId !== action.meta.requestId) return;
        state.payments.status = "succeeded";
        state.payments.data = action.payload;
      })
      .addCase(fetchPayments.rejected, (state, action) => {
        markFailed(state.payments, action.meta.requestId, action.error.message);
      })

      // Invoices
      .addCase(fetchInvoices.pending, (state, action) => {
        markLoading(state.invoices, action.meta.requestId);
      })
      .addCase(fetchInvoices.fulfilled, (state, action) => {
        if (state.invoices.requestId !== action.meta.requestId) return;
        state.invoices.status = "succeeded";
        state.invoices.data = action.payload;
      })
      .addCase(fetchInvoices.rejected, (state, action) => {
        markFailed(state.invoices, action.meta.requestId, action.error.message);
      })

      // Summary
      .addCase(fetchFinanceSummary.pending, (state, action) => {
        markLoading(state.summary, action.meta.requestId);
      })
      .addCase(fetchFinanceSummary.fulfilled, (state, action) => {
        if (state.summary.requestId !== action.meta.requestId) return;
        state.summary.status = "succeeded";
        state.summary.data = action.payload;
      })
      .addCase(fetchFinanceSummary.rejected, (state, action) => {
        markFailed(state.summary, action.meta.requestId, action.error.message);
      });
  },
});

export default financeSlice.reducer;
