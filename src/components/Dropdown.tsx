"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export interface DropdownOption {
  value: string;
  label: string;
  disabled?: boolean;
  hint?: string;
}

export interface DropdownGroup {
  label: string;
  options: DropdownOption[];
}

interface Props {
  value: string;
  placeholder: string;
  ariaLabel: string;
  options?: DropdownOption[];
  groups?: DropdownGroup[];
  disabled?: boolean;
  warn?: boolean;
  onSelect: (value: string) => void;
}

type Entry = { kind: "group"; label: string } | { kind: "option"; option: DropdownOption };

export default function Dropdown({
  value,
  placeholder,
  ariaLabel,
  options = [],
  groups = [],
  disabled = false,
  warn = false,
  onSelect,
}: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const entries = useMemo<Entry[]>(() => {
    const out: Entry[] = [];
    for (const g of groups) {
      out.push({ kind: "group", label: g.label });
      for (const o of g.options) out.push({ kind: "option", option: o });
    }
    for (const o of options) out.push({ kind: "option", option: o });
    return out;
  }, [groups, options]);

  const flat = useMemo(
    () => entries.filter((e): e is { kind: "option"; option: DropdownOption } => e.kind === "option"),
    [entries],
  );

  const selected = flat.find((e) => e.option.value === value)?.option;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    itemRefs.current[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const indexOf = (opt: DropdownOption) => flat.findIndex((e) => e.option.value === opt.value);

  const pick = (opt: DropdownOption) => {
    if (opt.disabled) return;
    onSelect(opt.value);
    setOpen(false);
  };

  const move = (dir: 1 | -1) => {
    setActive((i) => {
      let next = i;
      for (let k = 0; k < flat.length; k++) {
        next = (next + dir + flat.length) % flat.length;
        if (!flat[next].option.disabled) return next;
      }
      return i;
    });
  };

  const handleTriggerKey = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen(true);
      setActive(indexOf(selected ?? flat[0]?.option));
    }
  };

  const handleMenuKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const opt = flat[active]?.option;
      if (opt) pick(opt);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={handleTriggerKey}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-zinc-900 px-3 py-2 text-sm outline-none transition focus:border-zinc-600 disabled:opacity-50 ${
          warn ? "border-amber-600/60" : "border-zinc-800"
        }`}
      >
        <span className={`truncate ${selected ? "text-zinc-100" : "text-zinc-500"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <svg
          className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          onKeyDown={handleMenuKey}
          className="absolute z-50 mt-1.5 max-h-64 w-full overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-900 py-1 shadow-2xl shadow-black/50"
        >
          {entries.map((entry) => {
            if (entry.kind === "group") {
              return (
                <p
                  key={`group-${entry.label}`}
                  className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600"
                >
                  {entry.label}
                </p>
              );
            }
            const o = entry.option;
            const idx = indexOf(o);
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={o.value === value}
                disabled={o.disabled}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                onClick={() => pick(o)}
                onMouseEnter={() => setActive(idx)}
                className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-sm ${
                  o.disabled
                    ? "cursor-not-allowed text-zinc-600"
                    : active === idx
                      ? "bg-zinc-800 text-zinc-100"
                      : "text-zinc-300"
                }`}
              >
                <span className="truncate">{o.label}</span>
                <span className="flex shrink-0 items-center gap-2">
                  {o.hint && <span className="text-[10px] text-zinc-500">{o.hint}</span>}
                  {o.value === value && (
                    <svg className="h-3.5 w-3.5 text-emerald-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                      <path
                        fillRule="evenodd"
                        d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
