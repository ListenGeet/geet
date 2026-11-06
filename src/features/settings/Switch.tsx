'use client';
import { useId } from 'react';

/** A labelled on/off switch. The whole row is the 44px+ tap target. */
export default function Switch({
  label,
  help,
  checked,
  onChange,
}: {
  label: string;
  help?: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p id={`${id}-l`} className="text-[15px] font-semibold leading-snug">
          {label}
        </p>
        {help && (
          <p id={`${id}-d`} className="mt-1 text-sm leading-relaxed text-dim">
            {help}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={help ? `${id}-d` : undefined}
        onClick={() => onChange(!checked)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-white/25'}`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-1 size-6 rounded-full bg-white shadow transition-[left] ${checked ? 'left-7' : 'left-1'}`}
        />
      </button>
    </div>
  );
}
