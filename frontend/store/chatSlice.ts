import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import type { ChatStatus } from "ai";
import { apiFetch } from "@/lib/api";

export interface ChatMessagePart {
  type: "text";
  text: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  parts: ChatMessagePart[];
  /** Where an assistant answer came from. */
  source?: "gemini" | "mock";
}

export interface ChatState {
  messages: ChatMessage[];
  status: ChatStatus;
  error?: string;
}

interface AssistantResponse {
  answer: string;
  matched: boolean;
  source: "gemini" | "mock";
}

const HISTORY_LIMIT = 10;

const initialState: ChatState = {
  messages: [],
  status: "ready",
};

const textOf = (message: ChatMessage) =>
  message.parts.map((part) => part.text).join("\n");

/**
 * Ask the assistant about the latest user message. Earlier messages are sent
 * as conversation history (the API is stateless).
 */
const requestAnswer = createAsyncThunk<
  ChatMessage,
  void,
  { state: { chat: ChatState } }
>("chat/requestAnswer", async (_, { getState }) => {
  const messages = getState().chat.messages;
  const last = messages.at(-1);
  if (!last || last.role !== "user") {
    throw new Error("Nothing to send");
  }

  const history = messages.slice(0, -1).slice(-HISTORY_LIMIT).map((m) => ({
    role: m.role,
    content: textOf(m).slice(0, 4000),
  }));

  const response = await apiFetch<AssistantResponse>("/ai-assistant", {
    method: "POST",
    body: JSON.stringify({ query: textOf(last), history }),
  });

  return {
    id: crypto.randomUUID(),
    role: "assistant",
    parts: [{ type: "text", text: response.answer }],
    source: response.source,
  };
});

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    addUserMessage: (state, action: PayloadAction<string>) => {
      state.messages.push({
        id: crypto.randomUUID(),
        role: "user",
        parts: [{ type: "text", text: action.payload }],
      });
    },
    removeTrailingAnswer: (state) => {
      if (state.messages.at(-1)?.role === "assistant") {
        state.messages.pop();
      }
    },
    clearChat: (state) => {
      state.messages = [];
      state.status = "ready";
      state.error = undefined;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(requestAnswer.pending, (state) => {
        state.status = "submitted";
        state.error = undefined;
      })
      .addCase(requestAnswer.fulfilled, (state, action) => {
        state.status = "ready";
        state.messages.push(action.payload);
      })
      .addCase(requestAnswer.rejected, (state, action) => {
        state.status = "error";
        state.error = action.error.message ?? "The assistant is unavailable";
      });
  },
});

export const { addUserMessage, removeTrailingAnswer, clearChat } =
  chatSlice.actions;

type ChatThunkConfig = { state: { chat: ChatState } };
const notBusy = (_: unknown, { getState }: { getState: () => { chat: ChatState } }) =>
  getState().chat.status !== "submitted";

/** Add a user message and fetch the assistant's answer. */
export const sendChatMessage = createAsyncThunk<void, string, ChatThunkConfig>(
  "chat/send",
  async (text, { dispatch }) => {
    dispatch(addUserMessage(text));
    await dispatch(requestAnswer());
  },
  { condition: notBusy }
);

/** Re-ask the last question (replacing the last answer, if any). */
export const retryLastMessage = createAsyncThunk<void, void, ChatThunkConfig>(
  "chat/retry",
  async (_, { dispatch, getState }) => {
    dispatch(removeTrailingAnswer());
    if (getState().chat.messages.at(-1)?.role === "user") {
      await dispatch(requestAnswer());
    }
  },
  { condition: notBusy }
);

export default chatSlice.reducer;
