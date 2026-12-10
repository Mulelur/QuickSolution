import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Assistant",
  description:
    "Ask natural-language questions about payments and invoices, answered by Google Gemini or a rule-based fallback.",
};

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return children;
}
