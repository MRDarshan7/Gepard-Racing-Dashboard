import React from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  MousePointer2,
  ShieldCheck,
  Layers,
  UserCheck,
  Sliders,
} from 'lucide-react';

export default function AbstractUiMockup() {
  return (
    <div className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-2xl border border-[#171e19]/15 bg-white text-left shadow-2xl">
      {/* Browser Header */}
      <div className="flex items-center justify-between border-b border-[#171e19]/10 bg-[#f8f9fa] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-rose-400 ring-1 ring-black/10" />
          <span className="h-3 w-3 rounded-full bg-[#ffe17c] ring-1 ring-black/10" />
          <span className="h-3 w-3 rounded-full bg-emerald-400 ring-1 ring-black/10" />
        </div>
        <div className="rounded-md border border-[#171e19]/10 bg-white px-4 py-1 font-mono text-[11px] font-medium text-[#171e19]/70">
          gepard-racing.app / paddock-id-studio
        </div>
        <div className="hidden w-12 sm:block" />
      </div>

      {/* Body: 3-column Grid (Sidebar, Main Canvas, Properties Panel) */}
      <div className="grid grid-cols-1 divide-y divide-[#171e19]/10 md:grid-cols-12 md:divide-x md:divide-y-0">
        {/* Sidebar */}
        <div className="bg-[#f8f9fa]/70 p-4 md:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-display text-sm tracking-wide text-[#171e19]">
              SUBSYSTEMS
            </span>
            <Layers className="h-4 w-4 text-[#171e19]/50" />
          </div>
          <div className="space-y-1.5 text-xs font-medium">
            {[
              { label: 'Chassis & Aero', count: '08', active: true },
              { label: 'Powertrain', count: '06', active: false },
              { label: 'Brakes & Steering', count: '05', active: false },
              { label: 'Electronics & DAQ', count: '04', active: false },
              { label: 'Race Drivers', count: '03', active: false },
            ].map((item) => (
              <div
                key={item.label}
                className={`flex items-center justify-between rounded-lg px-2.5 py-2 ${
                  item.active
                    ? 'bg-[#171e19] text-white'
                    : 'text-[#171e19]/70 hover:bg-[#171e19]/5'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`font-mono text-[10px] font-bold ${
                    item.active ? 'text-[#ffe17c]' : 'text-[#171e19]/50'
                  }`}
                >
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Main Canvas */}
        <div className="relative flex min-h-[290px] items-center justify-center bg-grid-light p-6 md:col-span-6">
          {/* Centered White Card with subtle shadow */}
          <div className="relative w-full max-w-[270px] rounded-2xl border border-[#171e19]/10 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#171e19]/10 pb-2.5">
              <span className="font-display text-base text-[#171e19]">
                CREW PASS #041
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ffe17c] px-2 py-0.5 text-[10px] font-bold text-[#171e19]">
                <ShieldCheck className="h-3 w-3" />
                VERIFIED
              </span>
            </div>

            <div className="mt-3 flex gap-3">
              {/* 3.5:4.5 Passport Frame */}
              <div className="flex h-24 w-[75px] shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-[#171e19]/30 bg-[#f8f9fa]">
                <UserCheck className="h-6 w-6 text-[#171e19]/40" />
                <span className="mt-1 font-mono text-[9px] font-bold text-[#171e19]/50">
                  3.5 : 4.5
                </span>
              </div>

              <div className="flex-1 space-y-1.5 text-xs">
                <p className="font-display text-lg text-[#171e19]">
                  AARAV PATEL
                </p>
                <p className="font-mono text-[11px] font-bold text-[#171e19]/70">
                  22ME041 · 3RD YEAR
                </p>
                <div className="flex flex-wrap gap-1 pt-1">
                  <span className="rounded bg-[#171e19] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#ffe17c]">
                    O+
                  </span>
                  <span className="rounded border border-[#171e19]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#171e19]">
                    DRIVER
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Floating cursor icon with user name label */}
          <div className="pointer-events-none absolute bottom-7 right-8 flex items-start gap-1">
            <MousePointer2 className="h-5 w-5 fill-[#171e19] text-white drop-shadow" />
            <span className="mt-3 rounded-full bg-[#ffe17c] px-2.5 py-0.5 text-[10px] font-bold text-[#171e19] shadow-md ring-1 ring-[#171e19]/20">
              Captain · Reviewing
            </span>
          </div>
        </div>

        {/* Properties Panel */}
        <div className="bg-[#f8f9fa]/70 p-4 md:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-display text-sm tracking-wide text-[#171e19]">
              PROPERTIES
            </span>
            <Sliders className="h-4 w-4 text-[#171e19]/50" />
          </div>

          <div className="space-y-4">
            {/* Font Display title */}
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#171e19]/50">
                Typography
              </p>
              <div className="rounded-lg border border-[#171e19]/10 bg-white px-2.5 py-2">
                <p className="font-display text-sm text-[#171e19]">
                  ANTON DISPLAY
                </p>
                <p className="text-[11px] text-[#171e19]/60">
                  Satoshi · 400 / 500 / 700
                </p>
              </div>
            </div>

            {/* Mini alignment icons */}
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#171e19]/50">
                Photo Crop Alignment
              </p>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[#171e19]/10 bg-white p-1">
                <div className="flex items-center justify-center rounded py-1 text-[#171e19]/50">
                  <AlignLeft className="h-3.5 w-3.5" />
                </div>
                <div className="flex items-center justify-center rounded bg-[#171e19] py-1 text-[#ffe17c]">
                  <AlignCenter className="h-3.5 w-3.5" />
                </div>
                <div className="flex items-center justify-center rounded py-1 text-[#171e19]/50">
                  <AlignRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>

            {/* Hex color swatch (#FFE17C) */}
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#171e19]/50">
                Accent Swatch
              </p>
              <div className="flex items-center gap-2.5 rounded-lg border border-[#171e19]/10 bg-white px-2.5 py-2">
                <span className="h-5 w-5 rounded border border-[#171e19]/20 bg-[#ffe17c]" />
                <span className="font-mono text-xs font-bold text-[#171e19]">
                  #FFE17C
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
