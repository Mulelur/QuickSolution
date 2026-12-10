import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Agent Logs",
  description: "Recent activity and errors recorded by the data agents.",
};

export default function LogsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
