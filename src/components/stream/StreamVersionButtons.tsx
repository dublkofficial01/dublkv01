'use client';

import { NamedStream, streamVersionLabel, streamVersionStyle } from '@/lib/streamChannels';

export default function StreamVersionButtons({ versions, activeIndex, onSelect }: {
  versions: NamedStream[];
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <section aria-label="Streaming versions">
      <h3 className="text-xs font-bold text-gray-400 tracking-wider uppercase mb-3">Select version</h3>
      {versions.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-dark-800/80 px-4 py-3 text-sm text-gray-300">
          No streaming version is available yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Choose a dubbing or subtitle version">
          {versions.map((version, index) => {
            const label = streamVersionLabel(version, index);
            const selected = index === activeIndex;
            return (
              <button
                key={index}
                type="button"
                aria-pressed={selected}
                title={label}
                onClick={() => onSelect(index)}
                style={streamVersionStyle(label, selected)}
                className="min-w-0 min-h-[46px] flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-3 text-xs sm:text-sm font-bold leading-snug text-center break-words transition-[filter,box-shadow] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {selected && <span aria-hidden="true" className="shrink-0 text-[10px]">▶</span>}
                <span className="min-w-0 break-words">{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
