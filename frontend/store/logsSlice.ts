import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiFetch } from "@/lib/api";

export interface LogEntry {
  ts: string;
  kind: string;
  message: string;
  meta: Record<string, unknown>;
  error?: string;
}

export interface LogsState {
  logs: LogEntry[];
  status: "idle" | "loading" | "succeeded" | "failed";
  error?: string;
}

const initialState: LogsState = {
  logs: [],
  status: "idle",
};

export const fetchLogs = createAsyncThunk("logs/fetchLogs", () =>
  apiFetch<{ logs: LogEntry[] }>("/agent-logs?limit=200")
);

const logsSlice = createSlice({
  name: "logs",
  initialState,
  reducers: {
    clearLogs: (state) => {
      state.logs = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLogs.pending, (state) => {
        state.status = "loading";
        state.error = undefined;
      })
      .addCase(fetchLogs.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.logs = action.payload.logs;
      })
      .addCase(fetchLogs.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message;
      });
  },
});

export const { clearLogs } = logsSlice.actions;
export default logsSlice.reducer;
