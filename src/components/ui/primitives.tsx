import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../visual/Icon';

export const primary =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border-[1.5px] border-[#005f54] bg-action px-4 font-extrabold text-white shadow-xs hover:bg-ink hover:border-ink disabled:border-[#526966] disabled:bg-[#526966]';

export const secondary =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border-[1.5px] border-[#829aa3] bg-white px-4 font-bold text-ink shadow-xs hover:border-action hover:bg-[#f0f7f6] disabled:text-muted';

export const input =
  'min-h-11 w-full min-w-0 rounded-lg border-[1.5px] border-[#8ca3ac] bg-white px-3 text-ink placeholder:text-[#6d838b] focus:border-action focus:ring-2 focus:ring-action/20 focus:outline-none';

export const panel =
  'rounded-xl border-[1.5px] border-rule bg-white p-4 shadow-[0_2px_6px_rgba(7,59,64,0.07)] sm:p-5';

export const eyebrow = 'text-xs font-extrabold tracking-[.18em] uppercase';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 content-start gap-1.5 font-bold">
      {label}
      {children}
    </label>
  );
}

export function Heading({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[clamp(1.85rem,3vw,2.65rem)] leading-[1.13] font-extrabold tracking-[-.055em]">
          {title}
        </h1>
        {description && <p className="mt-2 text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,540px)] overflow-auto rounded-xl border-[1.5px] border-[#7e99a3] bg-paper p-5 text-ink shadow-2xl backdrop:bg-ink/65"
    >
      <div className="mb-4 flex items-center justify-between gap-4" data-no-print>
        <h2 id="modal-title" className="text-xl font-extrabold">
          {title}
        </h2>
        <button
          className="grid size-11 place-items-center rounded-lg border-[1.5px] border-rule bg-white hover:border-action"
          aria-label="Tutup"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Count({
  value,
  format = String,
  duration = 850,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
}) {
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [n, setN] = useState(reduced ? value : 0);
  const currentRef = useRef(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      currentRef.current = value;
      setN(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const from = currentRef.current;
    const draw = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(from + (value - from) * eased);
      currentRef.current = next;
      setN(next);
      if (p < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, reduced]);

  return <span className="tabular-nums">{format(n)}</span>;
}

export function useChartProgress(duration = 850, key = '') {
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [progress, setProgress] = useState(reduced ? 1 : 0);

  useEffect(() => {
    if (reduced) {
      setProgress(1);
      return;
    }
    setProgress(0);
    let frame = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setProgress(eased);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, key, reduced]);

  return progress;
}
