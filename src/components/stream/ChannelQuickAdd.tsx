'use client';

import { channelDisplayName, STREAM_CHANNELS } from '@/lib/streamChannels';

export default function ChannelQuickAdd({ onAdd }: { onAdd: (name: string) => void }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="text-[11px] text-dark-400">Quick Add:</span>
      {([ ...STREAM_CHANNELS, 'Custom'] as const).map(channel => (
        <button key={channel} type="button" onClick={() => onAdd(channel === 'Custom' ? '' : channel)}
          className="px-2.5 py-1.5 text-xs rounded-md bg-white/5 hover:bg-white/10 text-dark-200 border border-white/10">
          + {channel === 'Custom' ? 'Custom' : channelDisplayName(channel)}
        </button>
      ))}
    </div>
  );
}
