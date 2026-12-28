import { seats } from '../../lib/constants';
import type { Trip } from '../../types';
import { Icon } from './Icon';

const seatStyles: Record<string, string> = {
  available: 'bg-[#edf4ec] border-[#b5cdc0] text-ink',
  sold: 'bg-[#14695f] border-[#14695f] text-white',
  selected: 'bg-amber border-[#936208] text-ink',
  held: 'bg-[#f9e6b2] border-[#9b731a] text-ink',
  blocked: 'bg-[#e8e7df] border-[#c0c0b3] text-[#515950]',
};

export function Cabin({
  trip,
  status,
  onSeat,
  list = false,
}: {
  trip: Trip;
  status: (s: string) => string;
  onSeat: (s: string) => void;
  list?: boolean;
}) {
  const keys = seats.filter((s) => trip.layout === 4 || !s.endsWith('C'));
  const label: Record<string, string> = {
    available: 'Tersedia',
    sold: 'Terisi',
    selected: 'Dipilih',
    held: 'Ditahan',
    blocked: 'Diblokir',
  };

  return (
    <div>
      <div className="rounded-2xl border border-rule bg-[#f9f8f0] p-2.5 sm:p-3">
        {!list && (
          <div className="mb-2 flex items-center justify-between border-b border-dashed border-rule px-1 pb-2 text-xs font-bold tracking-widest text-muted">
            <span className="flex items-center gap-1.5">
              <Icon name="door" size={15} /> PINTU
            </span>
            <span>DEPAN BUS</span>
            <Icon name="wheel" size={17} />
          </div>
        )}
        <div
          className={
            list
              ? 'grid grid-cols-2 gap-1.5'
              : `grid ${
                  trip.layout === 4
                    ? 'grid-cols-[1fr_1fr_.24fr_1fr_1fr]'
                    : 'grid-cols-[1fr_1fr_.24fr_1fr]'
                } gap-1.5`
          }
        >
          {keys.map((s) => {
            const v = status(s);
            return (
              <button
                type="button"
                key={s}
                aria-label={`Kursi ${s} · ${label[v]}${s === '1A' ? ' · aksesibel' : ''}`}
                aria-pressed={v === 'selected'}
                onClick={() => onSeat(s)}
                className={`min-h-11 rounded-md border text-sm font-extrabold tabular-nums ${seatStyles[v]} ${
                  !list && s.endsWith('A') ? 'col-start-1' : ''
                } ${!list && s.endsWith('C') ? 'col-start-4' : ''} ${
                  !list && trip.layout === 3 && s.endsWith('D') ? 'col-start-4' : ''
                }`}
              >
                {s}
                {s === '1A' && (
                  <span className="ml-0.5 text-xs" aria-hidden="true">
                    {' '}
                    ♿︎
                  </span>
                )}
                {list && <span className="ml-1 text-xs">· {label[v]}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 text-xs font-bold text-muted">
        {Object.entries(label).map(([key, value]) => (
          <span key={key} className="flex items-center gap-1.5">
            <i className={`size-3 rounded-[3px] border ${seatStyles[key]}`} />
            {value}
          </span>
        ))}
        <span>1A · aksesibel</span>
      </div>
    </div>
  );
}
