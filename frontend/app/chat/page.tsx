"use client";

import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CopyIcon, RefreshCcwIcon, Sparkles, Trash2 } from "lucide-react";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { Loader } from "@/components/ai-elements/loader";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/status-states";
import type { AppDispatch, RootState } from "@/store";
import {
  clearChat,
  retryLastMessage,
  sendChatMessage,
} from "@/store/chatSlice";

const SUGGESTIONS = [
  "How many unpaid invoices do we have?",
  "What payments came in during the last 30 days?",
  "Give me an overview of payments and invoices.",
];

export default function ChatPage() {
  const dispatch = useDispatch<AppDispatch>();
  const messages = useSelector((s: RootState) => s.chat.messages);
  const status = useSelector((s: RootState) => s.chat.status);
  const error = useSelector((s: RootState) => s.chat.error);
  const [input, setInput] = useState("");

  const busy = status === "submitted";

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    dispatch(sendChatMessage(trimmed));
    setInput("");
  };

  const handleSubmit = (message: PromptInputMessage) => send(message.text);

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-4xl flex-col px-4 py-6 sm:px-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            AI Assistant
          </h1>
          <p className="text-sm text-muted-foreground">
            Ask questions about the payments and invoices data.
          </p>
        </div>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dispatch(clearChat())}
            disabled={busy}
          >
            <Trash2 /> Clear
          </Button>
        )}
      </div>

      <Conversation className="min-h-0 flex-1 rounded-xl border bg-background">
        <ConversationContent>
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={<Sparkles className="size-8" />}
              title="Ask about your accounts"
              description="Answers use Google Gemini when it is configured, otherwise a rule-based assistant that reads the same data."
            />
          ) : (
            messages.map((message, index) => {
              const text = message.parts.map((p) => p.text).join("\n");
              const isLast = index === messages.length - 1;
              return (
                <Message key={message.id} from={message.role}>
                  <MessageContent>
                    <MessageResponse>{text}</MessageResponse>
                  </MessageContent>

                  {message.role === "assistant" && (
                    <MessageActions>
                      {isLast && (
                        <MessageAction
                          onClick={() => dispatch(retryLastMessage())}
                          label="Retry"
                          tooltip="Regenerate answer"
                          disabled={busy}
                        >
                          <RefreshCcwIcon className="size-3" />
                        </MessageAction>
                      )}
                      <MessageAction
                        onClick={() => navigator.clipboard.writeText(text)}
                        label="Copy"
                        tooltip="Copy"
                      >
                        <CopyIcon className="size-3" />
                      </MessageAction>
                      {message.source === "mock" && (
                        <span className="text-xs text-muted-foreground">
                          Rule-based answer
                        </span>
                      )}
                    </MessageActions>
                  )}
                </Message>
              );
            })
          )}

          {busy && <Loader />}

          {status === "error" && (
            <ErrorState
              title="The assistant could not answer"
              message={error}
              onRetry={() => dispatch(retryLastMessage())}
            />
          )}
        </ConversationContent>

        <ConversationScrollButton />
      </Conversation>

      {messages.length === 0 && (
        <Suggestions className="mt-4">
          {SUGGESTIONS.map((suggestion) => (
            <Suggestion
              key={suggestion}
              suggestion={suggestion}
              onClick={send}
              disabled={busy}
            />
          ))}
        </Suggestions>
      )}

      <PromptInput onSubmit={handleSubmit} className="mt-4">
        <PromptInputBody>
          <PromptInputTextarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about payments or invoices…"
            maxLength={2000}
          />
        </PromptInputBody>
        <PromptInputFooter className="justify-end">
          <PromptInputSubmit
            disabled={busy || !input.trim()}
            status={status}
          />
        </PromptInputFooter>
      </PromptInput>
    </div>
  );
}
