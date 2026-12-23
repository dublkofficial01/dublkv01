'use client';

import { canonicalChannel, channelDisplayName, isLegacyStreamName, STREAM_CHANNELS } from '@/lib/streamChannels';

export default function ChannelNameField({ value, onChange }: {
  value: string;
  onChange: (name: string) => void;
}) {
  const canonical = canonicalChannel(value);
  const legacy = Boolean(value.trim()) && isLegacyStreamName(value);
  const selected = canonical || (legacy ? '__legacy' : '__custom');
  return (
    <div className="flex flex-col gap-1.5 min-w-0 w-full sm:w-auto sm:min-w-[150px]">
      <select
        aria-label="TV channel or streaming version"
        value={selected}
        onChange={(e) => {
          if (e.target.value === '__custom') onChange('');
          else if (e.target.value !== '__legacy') onChange(e.target.value);
        }}
        className="w-full px-3 py-1.5 rounded-lg bg-dark-900 border border-white/10 text-white text-xs font-semibold"
      >
        {legacy && <option value="__legacy">Unassigned ({value})</option>}
        {STREAM_CHANNELS.map(channel => <option key={channel} value={channel}>{channelDisplayName(channel)}</option>)}
        <option value="__custom">Custom version</option>
      </select>
      {selected === '__custom' && (
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          aria-label="Custom version name"
          placeholder="Enter channel or version name"
          className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs"
        />
      )}
    </div>
  );
}
