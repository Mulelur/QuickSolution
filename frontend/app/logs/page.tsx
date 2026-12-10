"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RefreshCw } from "lucide-react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  EmptyState,
  ErrorState,
  Skeleton,
} from "@/components/status-states";
import type { AppDispatch, RootState } from "@/store";
import { fetchLogs, type LogEntry } from "@/store/logsSlice";

const formatTime = (ts: string) =>
  new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

function Details({ entry }: { entry: LogEntry }) {
  const meta = Object.keys(entry.meta ?? {}).length
    ? JSON.stringify(entry.meta)
    : "";
  return (
    <div className="max-w-md space-y-1">
      {entry.error && (
        <p className="break-words text-destructive">{entry.error}</p>
      )}
      {meta && (
        <code className="block break-all font-mono text-xs text-muted-foreground">
          {meta}
        </code>
      )}
    </div>
  );
}

export default function LogsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const logs = useSelector((s: RootState) => s.logs.logs);
  const status = useSelector((s: RootState) => s.logs.status);
  const error = useSelector((s: RootState) => s.logs.error);

  useEffect(() => {
    const request = dispatch(fetchLogs());
    return () => request.abort();
  }, [dispatch]);

  const loading = status === "loading" || status === "idle";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Agent Logs</h1>
          <p className="text-sm text-muted-foreground">
            Recent requests, assistant queries and errors, newest first.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => dispatch(fetchLogs())}
          disabled={status === "loading"}
        >
          <RefreshCw className={status === "loading" ? "animate-spin" : ""} />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
          <CardDescription>
            Logs are kept in memory by the API instance that served the request.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {status === "failed" ? (
            <ErrorState
              title="Could not load logs"
              message={error}
              onRetry={() => dispatch(fetchLogs())}
            />
          ) : loading && logs.length === 0 ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <EmptyState
              title="No activity yet"
              description="Use the dashboard or the assistant, then refresh."
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Kind</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((entry, i) => (
                    <TableRow key={`${entry.ts}-${i}`}>
                      <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums">
                        {formatTime(entry.ts)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            entry.error || entry.kind.includes("error")
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {entry.kind}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {entry.message}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <Details entry={entry} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
