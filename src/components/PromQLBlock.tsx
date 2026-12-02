import { useState } from 'react';
import { Check, Copy, Info } from 'lucide-react';
import { LanguageMode, PromQLExample } from '../types/lab';
import { pickText } from '../data/troubleshootingScenarios';

interface PromQLBlockProps {
  example: PromQLExample;
  language: LanguageMode;
}

const TOKEN_REGEX =
  /\b(sum|rate|increase|avg|histogram_quantile|by|without)\b|(\{[^}]*\})|(\[\d+[smhd]\])/g;

export function highlightPromQL(query: string) {
  const parts: Array<{ text: string; cls: string }> = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  const regex = new RegExp(TOKEN_REGEX.source, 'g');

  while ((match = regex.exec(query)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ text: query.slice(lastIdx, match.index), cls: 'text-slate-200' });
    }
    if (match[1]) {
      parts.push({ text: match[1], cls: 'text-purple-300 font-semibold' });
    } else if (match[2]) {
      parts.push({ text: match[2], cls: 'text-cyan-300' });
    } else if (match[3]) {
      parts.push({ text: match[3], cls: 'text-amber-300' });
    }
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < query.length) {
    parts.push({ text: query.slice(lastIdx), cls: 'text-slate-200' });
  }
  return parts;
}

export function PromQLBlock({ example, language }: PromQLBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(example.query);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in some iframe contexts
    }
  };

  const tokens = highlightPromQL(example.query);

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0B1222] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-slate-800/80 bg-[#0F172A]">
        <span className="text-xs font-medium text-slate-200 truncate">{example.title}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3 text-slate-400" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed bg-[#070C18]">
        <code>
          {tokens.map((t, i) => (
            <span key={i} className={t.cls}>
              {t.text}
            </span>
          ))}
        </code>
      </pre>

      <div className="px-3.5 py-2.5 space-y-1.5 border-t border-slate-800/80 text-xs text-slate-300">
        <p className="leading-relaxed">{pickText(example.explanation, language)}</p>
        <div className="text-[11px] font-mono text-cyan-300 tabular-nums">
          Simulated Output: {example.sampleOutput}
        </div>
        {example.caveat && (
          <div className="flex items-start gap-1.5 text-[11px] text-amber-300 pt-1">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{example.caveat}</span>
          </div>
        )}
      </div>
    </div>
  );
}
