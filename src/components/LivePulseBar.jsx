import React from 'react';

export function LivePulseBar() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0DCD0] bg-[#FFF8F3] px-2.5 py-1 text-[11px] font-semibold text-[#3B1F14]">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0F766E] opacity-65" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0F766E]" />
      </span>
      Live
    </span>
  );
}
