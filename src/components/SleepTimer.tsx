'use client';
import { useEffect, useRef, useState } from 'react';
import { Modal } from './ui';
import type { PlayerState } from './player-types';

type SleepSchedule = { enabled: boolean; start: string; end: string };
type SleepTimerState = { deadline: number; label: string } | null;
const DEFAULT_SLEEP_SCHEDULE: SleepSchedule = { enabled: false, start: '22:00', end: '06:00' };

function scheduleDeadline(now: number, { start, end }: SleepSchedule): number | null {
  const [startHour, startMinute] = start.split(':').map(Number);
  const [endHour, endMinute] = end.split(':').map(Number);
  const startAt = new Date(now);
  startAt.setHours(startHour, startMinute, 0, 0);
  const endAt = new Date(now);
  endAt.setHours(endHour, endMinute, 0, 0);
  if (startAt.getTime() === endAt.getTime()) return null;
  if (startAt < endAt) return now >= startAt.getTime() && now < endAt.getTime() ? endAt.getTime() : null;
  if (now >= startAt.getTime()) {
    endAt.setDate(endAt.getDate() + 1);
    return endAt.getTime();
  }
  return now < endAt.getTime() ? endAt.getTime() : null;
}

function sleepTime(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function SleepTimer({ p, open, onClose }: { p: PlayerState; open: boolean; onClose: () => void }) {
  const [timer, setTimer] = useState<SleepTimerState>(null);
  const [schedule, setSchedule] = useState(DEFAULT_SLEEP_SCHEDULE);
  const [minutes, setMinutes] = useState('30');
  const [now, setNow] = useState(Date.now());
  const [ready, setReady] = useState(false);
  const timerRef = useRef(timer);
  timerRef.current = timer;
  const scheduleRef = useRef(schedule);
  scheduleRef.current = schedule;
  const readyRef = useRef(ready);
  readyRef.current = ready;
  const pauseRef = useRef(p.pause);
  pauseRef.current = p.pause;

  useEffect(() => {
    try {
      const storedTimer = localStorage.getItem('lg_sleep_timer');
      const storedSchedule = localStorage.getItem('lg_sleep_schedule');
      if (storedTimer) {
        const parsed = JSON.parse(storedTimer) as SleepTimerState;
        if (parsed && typeof parsed.deadline === 'number' && parsed.deadline > Date.now()) setTimer(parsed);
        else if (parsed?.deadline) {
          pauseRef.current();
          localStorage.removeItem('lg_sleep_timer');
        }
      }
      if (storedSchedule) {
        const parsed = JSON.parse(storedSchedule) as Partial<SleepSchedule>;
        if (
          typeof parsed.enabled === 'boolean' &&
          /^\d{2}:\d{2}$/.test(parsed.start || '') &&
          /^\d{2}:\d{2}$/.test(parsed.end || '')
        ) {
          setSchedule({ enabled: parsed.enabled, start: parsed.start!, end: parsed.end! });
        }
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      if (!readyRef.current) return;
      const active = timerRef.current;
      if (active && active.deadline <= at) {
        pauseRef.current();
        timerRef.current = null;
        setTimer(null);
        try {
          localStorage.removeItem('lg_sleep_timer');
        } catch {}
      }
      const currentSchedule = scheduleRef.current;
      if (!timerRef.current && currentSchedule.enabled) {
        const deadline = scheduleDeadline(at, currentSchedule);
        if (deadline) {
          const next = { deadline, label: 'Night schedule' };
          timerRef.current = next;
          setTimer(next);
          try {
            localStorage.setItem('lg_sleep_timer', JSON.stringify(next));
          } catch {}
        }
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const begin = (durationMs: number, label: string) => {
    const next = { deadline: Date.now() + durationMs, label };
    timerRef.current = next;
    setTimer(next);
    try {
      localStorage.setItem('lg_sleep_timer', JSON.stringify(next));
    } catch {}
  };
  const cancel = () => {
    timerRef.current = null;
    setTimer(null);
    try {
      localStorage.removeItem('lg_sleep_timer');
    } catch {}
  };
  const updateSchedule = (next: SleepSchedule) => {
    scheduleRef.current = next;
    setSchedule(next);
    if (timerRef.current?.label === 'Night schedule') cancel();
    try {
      localStorage.setItem('lg_sleep_schedule', JSON.stringify(next));
    } catch {}
  };
  const presets = [15, 30, 45, 60];

  return open ? (
    <Modal title="Sleep timer" onClose={onClose}>
      <div className="space-y-5">
        {timer && (
          <div
            className="flex items-center justify-between gap-3 rounded-lg bg-plum2 px-4 py-3"
            aria-live="polite"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-accent2">{timer.label}</p>
              <p className="text-xs text-dim mt-0.5">Pauses in {sleepTime(timer.deadline - now)}</p>
            </div>
            <button onClick={cancel} className="btn btn-ghost shrink-0">
              Cancel
            </button>
          </div>
        )}
        <section>
          <h3 className="text-[11px] uppercase tracking-widest text-dim mb-2">Stop after</h3>
          <div className="grid grid-cols-4 gap-2">
            {presets.map((value) => (
              <button
                key={value}
                onClick={() => begin(value * 60_000, `${value} minutes`)}
                className="btn btn-ghost min-h-12"
              >
                {value} min
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2 mt-3">
            <label className="flex-1 text-sm text-dim">
              Custom minutes
              <input
                type="number"
                min="1"
                max="720"
                step="1"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className="mt-1 w-full min-h-12 rounded-lg bg-plum2 border border-transparent px-3 text-white focus:border-white outline-none"
              />
            </label>
            <button
              onClick={() => {
                const value = Number(minutes);
                if (Number.isFinite(value) && value >= 1 && value <= 720)
                  begin(value * 60_000, `${value} minutes`);
              }}
              disabled={!Number(minutes) || Number(minutes) < 1 || Number(minutes) > 720}
              className="btn btn-primary min-h-12"
            >
              Start
            </button>
          </div>
          <button
            onClick={() => begin(Math.max(1000, (p.duration - p.position) * 1000), 'End of current track')}
            disabled={!p.current || !p.duration || p.duration <= p.position}
            className="btn btn-ghost w-full mt-2 min-h-12"
          >
            At the end of this track
          </button>
        </section>
        <section className="border-t border-white/10 pt-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Night schedule</h3>
              <p className="text-xs text-dim mt-0.5">Pause playback during this window</p>
            </div>
            <button
              role="switch"
              aria-checked={schedule.enabled}
              aria-label="Enable night schedule"
              onClick={() => updateSchedule({ ...schedule, enabled: !schedule.enabled })}
              className={`relative h-8 w-14 shrink-0 rounded-full transition-colors before:absolute before:-inset-2 ${schedule.enabled ? 'bg-accent' : 'bg-white/25'}`}
            >
              <span
                className={`absolute top-1 size-6 rounded-full ${schedule.enabled ? 'bg-black left-7' : 'bg-white left-1'} shadow transition-all`}
              />
            </button>
          </div>
          <div className={`grid grid-cols-2 gap-3 mt-3 ${schedule.enabled ? '' : 'opacity-50'}`}>
            <label className="text-xs text-dim">
              From
              <input
                type="time"
                value={schedule.start}
                disabled={!schedule.enabled}
                onChange={(e) => updateSchedule({ ...schedule, start: e.target.value })}
                className="mt-1 w-full min-h-12 rounded-lg bg-plum2 border border-transparent px-3 text-white focus:border-white outline-none"
              />
            </label>
            <label className="text-xs text-dim">
              Until
              <input
                type="time"
                value={schedule.end}
                disabled={!schedule.enabled}
                onChange={(e) => updateSchedule({ ...schedule, end: e.target.value })}
                className="mt-1 w-full min-h-12 rounded-lg bg-plum2 border border-transparent px-3 text-white focus:border-white outline-none"
              />
            </label>
          </div>
        </section>
      </div>
    </Modal>
  ) : null;
}
