"use client";
import type { ElementType } from "react";

export type Stat = { label: string; value: string | number; icon: ElementType; color: string; bg: string };

export default function StatsCard({ items }: { items: Stat[] }) {
  return (
    <div
      className="bg-white rounded-2xl border border-gray-100 p-6 mb-8 grid divide-x divide-gray-100"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((s) => {
        const Icon = s.icon;
        return (
          <div key={s.label} className="flex items-center gap-4 px-6 first:pl-0 last:pr-0">
            <div className={`size-12 rounded-full ${s.bg} ${s.color} flex items-center justify-center shrink-0`}>
              <Icon size={22} />
            </div>
            <div>
              <p className="text-xs text-gray-400">{s.label}</p>
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}