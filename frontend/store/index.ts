import { configureStore } from "@reduxjs/toolkit";
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
  type PersistConfig,
  type Storage,
} from "redux-persist";
import createWebStorage from "redux-persist/lib/storage/createWebStorage";

import chatReducer, { type ChatState } from "./chatSlice";
import logsReducer from "./logsSlice";
import financeReducer from "./financeSlice";

// localStorage in the browser, a no-op during server rendering.
const noopStorage: Storage = {
  getItem: async () => null,
  setItem: async <T,>(_key: string, value: T) => value,
  removeItem: async () => undefined,
};
const storage =
  typeof window !== "undefined" ? createWebStorage("local") : noopStorage;

// Only the chat history is persisted between visits.
const chatPersistConfig: PersistConfig<ChatState> = {
  key: "chat",
  storage,
  whitelist: ["messages"],
};

const persistedChatReducer = persistReducer(chatPersistConfig, chatReducer);

export const store = configureStore({
  reducer: {
    chat: persistedChatReducer,
    finance: financeReducer,
    logs: logsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
