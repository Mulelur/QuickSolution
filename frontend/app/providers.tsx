"use client";

import { Provider } from "react-redux";
import { store } from "@/store";

// The chat slice is persisted to localStorage by redux-persist (see store/index.ts);
// it rehydrates in the background, so pages render immediately.
export default function Providers({ children }: { children: React.ReactNode }) {
  return <Provider store={store}>{children}</Provider>;
}
