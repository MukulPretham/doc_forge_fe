"use client";

import { useEffect, useRef } from "react";
import type { ActivityEntry, Message, ProviderDef } from "@/lib/types";
import { describeModel } from "@/lib/api";

interface Props {
  messages: Message[];
  streaming: string;
  activity: ActivityEntry[];
  providers: ProviderDef[];
  provider: string | null;
  model: string | null;
}

const nodeLabel: Record<string, string> = {
  classify_intent: "Understanding your request",
  fetch_tree: "Fetching repository tree",
  select_files: "Selecting files to explore",
  explore: "Exploring codebase",
  draft_docs: "Drafting documentation",
  review: "Preparing drafts for review",
  answer: "Answering your question",
  create_pr: "Opening pull request",
};

const INTERNAL_PREFIXES = [
  "selected file(s) to explore:",
  "drafting complete.",
  "documentation summary",
  "below is the documentation for the repository",
  "i've created the following documentation",
  "i've generated the following documentation",
];

function isInternalMessage(m: Message): boolean {
  const text = (m.content?.text ?? "").trim();
  if (text === "") return true;
  if (m.content?.type === "tool") return true;
  if (text.startsWith("{")) return true;
  const lower = text.toLowerCase();
  return INTERNAL_PREFIXES.some((p) => lower.startsWith(p));
}

export default function ChatWindow({
  messages,
  streaming,
  activity,
  providers,
  provider,
  model,
}: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, streaming.length, activity.length]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
      {messages.length === 0 && streaming === "" && activity.length === 0 && (
        <div className="mx-auto mt-16 max-w-lg text-center">
          <p className="text-lg font-medium text-zinc-300">No messages yet</p>
          <p className="mt-2 text-sm leading-6 text-zinc-500">
            Pick a repository and a model, then send a message. DocForge will explore your codebase,
            draft documentation, and open a pull request — all reviewable in this chat.
          </p>
        </div>
      )}

      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        {messages.map((m) => {
          const text = m.content?.text ?? "";
          if (m.role !== "user" && isInternalMessage(m)) return null;
          if (m.role === "user") {
            return (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-emerald-500/15 px-4 py-2.5 text-sm leading-6 text-emerald-50 ring-1 ring-emerald-500/20">
                  {text}
                </div>
              </div>
            );
          }
          return (
            <div key={m.id} className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-zinc-900 px-4 py-2.5 text-sm leading-6 text-zinc-200 ring-1 ring-zinc-800">
                {text}
                {m.model && (
                  <span className="mt-1 block text-[10px] text-zinc-500">
                    {describeModel(providers, m.provider ?? "", m.model)}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {streaming !== "" && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-zinc-900 px-4 py-2.5 text-sm leading-6 text-zinc-200 ring-1 ring-zinc-800">
              {streaming}
              <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-emerald-400 align-middle" />
            </div>
          </div>
        )}

        {activity.length > 0 && (
          <div className="flex flex-col items-center gap-1.5 pt-2">
            {activity.map((a, i) => (
              <div
                key={`${a.node}-${i}`}
                className="flex items-center gap-2 rounded-full bg-zinc-900 px-3 py-1 text-xs text-zinc-400 ring-1 ring-zinc-800"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                {nodeLabel[a.node ?? ""] ?? a.node ?? a.summary}
              </div>
            ))}
          </div>
        )}
        {activity.length > 0 && streaming === "" && (
          <p className="text-center text-xs text-zinc-600">
            model: {describeModel(providers, provider ?? "", model ?? "")}
          </p>
        )}
      </div>
      <div ref={endRef} />
    </div>
  );
}
