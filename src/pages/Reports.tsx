import { useState } from 'react';
import { stops } from '../lib/constants';
import { capacity, money, route } from '../lib/domain';
import type { Desk } from '../types';
import { Count, Heading, panel, secondary, useChartProgress } from '../components/ui/primitives';
import { RecordFilters } from '../components/ui/RecordFilters';
import { useRecordFilters } from '../components/ui/useRecordFilters';

export function Reports(d: Desk) {
  const f = useRecordFilters(d);
  const [hidden, setHidden] = useState<string[]>([]);
  const [tip, setTip] = useState('');

  const tickets = d.state.tickets.filter(
    (t) =>
      !t.cancelled &&
      f.filtered.some((x) => x.id === t.trip) &&
      (!f.date || t.date === f.date),
  );
  const live = tickets.filter((t) =>
    ['Sudah Naik', 'Turun'].includes(t.status),
  );
  const total = tickets.reduce((n, t) => n + t.amount, 0);

  const stopCounts = stops.map((name) => [
    live.filter(
      (t) =>
        route(d.state.trips.find((x) => x.id === t.trip)!)[t.from] === name,
    ).length,
    live.filter(
      (t) =>
        t.status === 'Turun' &&
        route(d.state.trips.find((x) => x.id === t.trip)!)[t.to] === name,
    ).length,
  ]);
  const max = Math.max(1, ...stopCounts.flat());
  const cap = f.filtered.reduce((n, t) => n + capacity(t), 0);
  const legs = [0, 1, 2].map(
    (i) => live.filter((t) => t.from <= i && t.to > i).length,
  );
  const amounts = ['Tunai', 'QRIS', 'Transfer'].map((m, i) => ({
    m,
    c: ['#f59e0b', '#3b82f6', '#10b981'][i],
    n: tickets
      .filter((t) => t.method === m)
      .reduce((n, t) => n + t.amount, 0),
  }));
  const visible = amounts.filter((x) => !hidden.includes(x.m) && x.n > 0);
  const vtotal = visible.reduce((n, x) => n + x.n, 0);

  const k = `${f.date}/${f.filtered.map((t) => t.id).join(',')}/${hidden.join(',')}`;
  const anim = useChartProgress(850, k);

  let angle = 0;
  const maxSweep = 360 * anim;
  const wedgeList = visible.map((x) => {
    const start = angle;
    angle += (x.n / vtotal) * maxSweep;
    return `${x.c} ${start}deg ${Math.max(start, angle - 2)}deg, #073b40 ${Math.max(
      start,
      angle - 2,
    )}deg ${angle}deg`;
  });
  if (maxSweep < 360 && wedgeList.length) {
    wedgeList.push(`#164e54 ${angle}deg 360deg`);
  }
  const wedges = wedgeList.join(', ');

  const toggle = (s: string) => {
    setTip('');
    setHidden((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]));
  };
  const legPoints = legs
    .map((n, i) => {
      const targetY = 135 - (cap ? n / cap : 0) * 105;
      const y = 135 - (135 - targetY) * anim;
      return `${40 + i * 130},${y}`;
    })
    .join(' ');

  return (
    <>
      <Heading
        title="Laporan Perjalanan"
        description="Arus penumpang, okupansi, dan metode pembayaran."
      />
      <RecordFilters {...f.props} />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          ['Penumpang aktif', tickets.length],
          ['Penumpang naik', live.length],
          ['Pendapatan', total],
        ].map(([label, num], i) => (
          <div className={`${panel} min-w-0`} key={label}>
            <p className="font-bold text-muted">{label}</p>
            <p className="break-words font-display text-[clamp(2rem,4vw,3.75rem)] leading-tight font-bold">
              <Count value={Number(num)} format={i === 2 ? money : String} />
            </p>
          </div>
        ))}
      </div>
      {!tickets.length && (
        <p className="mb-4 font-bold text-muted">
          Tidak ada transaksi untuk filter ini.
        </p>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        <section className={panel}>
          <h2 className="text-xl font-extrabold">Naik & turun per titik</h2>
          <div className="flex flex-wrap gap-2">
            {['Naik', 'Turun'].map((s, i) => (
              <button
                key={s}
                className={secondary}
                aria-pressed={!hidden.includes(s)}
                onClick={() => toggle(s)}
              >
                <i
                  className={`size-3 rounded ${
                    i ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                />
                {s}
              </button>
            ))}
          </div>
          <div
            key={k}
            className="mt-2 grid grid-cols-4 gap-1 [animation:chart-in_650ms_ease-out]"
          >
            {stopCounts.map(([a, b], i) => (
              <div
                key={stops[i]}
                className="grid min-w-0 justify-items-center"
              >
                <div className="flex h-36 w-full max-w-24 items-end justify-center gap-1 border-b border-rule px-1">
                  {[a, b].map(
                    (n, j) =>
                      !hidden.includes(j ? 'Turun' : 'Naik') && (
                        <button
                          key={j}
                          className="flex h-full min-w-0 flex-1 flex-col justify-end"
                          aria-label={`${stops[i]} ${j ? 'turun' : 'naik'}: ${n}`}
                          onClick={() =>
                            setTip(
                              `${stops[i]} · ${j ? 'Turun' : 'Naik'}: ${n} penumpang`,
                            )
                          }
                        >
                          <span className="text-xs font-bold">{n}</span>
                          <span
                            className={`rounded-t-sm ${
                              j
                                ? 'bg-gradient-to-t from-rose-600 to-pink-400'
                                : 'bg-gradient-to-t from-emerald-600 to-teal-400'
                            }`}
                            style={{ height: `${Math.max(2, (n / max) * 82 * anim)}%` }}
                          />
                        </button>
                      ),
                  )}
                </div>
                <b className="mt-2 max-w-full break-words text-center text-xs">
                  {stops[i]}
                </b>
              </div>
            ))}
          </div>
        </section>

        <section className={panel}>
          <h2 className="text-xl font-extrabold">Okupansi per segmen</h2>
          <button
            className={`${secondary} mt-1`}
            aria-pressed={!hidden.includes('Okupansi')}
            onClick={() => toggle('Okupansi')}
          >
            <i className="size-3 rounded bg-[#6747c5]" /> Penumpang / kapasitas
          </button>
          <svg
            viewBox="0 0 340 154"
            key={k}
            className="mx-auto h-40 w-full [animation:chart-in_650ms_ease-out]"
            role="img"
            aria-label={`Okupansi per segmen: ${legs
              .map((n) => `${n} dari ${cap}`)
              .join(', ')}`}
          >
            <path
              d="M25 29h300m-300 53h300m-300 53h300"
              fill="none"
              stroke="#cbd5cc"
              strokeDasharray="5 4"
            />
            {!hidden.includes('Okupansi') && (
              <>
                <defs>
                  <linearGradient id="repLine" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0d9488" />
                    <stop offset="50%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
                <polyline
                  points={legPoints}
                  fill="none"
                  stroke="url(#repLine)"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                {legs.map((n, i) => {
                  const targetY = 135 - (cap ? n / cap : 0) * 105;
                  const cy = 135 - (135 - targetY) * anim;
                  return (
                    <g key={i}>
                      <circle
                        cx={40 + i * 130}
                        cy={cy}
                        r="6"
                        fill={['#0d9488', '#3b82f6', '#8b5cf6'][i]}
                        stroke="#fff"
                        strokeWidth="2"
                      />
                      <text
                        x={40 + i * 130}
                        y={cy - 15}
                        textAnchor="middle"
                        fill="#073b40"
                        fontSize="12"
                        fontWeight="700"
                      >
                        {n}/{cap}
                      </text>
                    </g>
                  );
                })}
              </>
            )}
          </svg>
          <div className="grid grid-cols-3 gap-1">
            {legs.map((n, i) => (
              <button
                key={i}
                className="min-h-11 rounded border border-rule px-1 font-bold"
                onClick={() =>
                  setTip(`Segmen ${i + 1}: ${n} dari ${cap} kursi`)
                }
              >
                Segmen {i + 1}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-xl bg-ink p-5 text-white">
          <h2 className="text-xl font-extrabold">Pembayaran</h2>
          <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row">
            <div
              key={k}
              role="img"
              aria-label={
                visible.map((x) => `${x.m}: ${money(x.n)}`).join(', ') ||
                'Tidak ada pembayaran'
              }
              className="grid size-36 shrink-0 place-items-center rounded-full [animation:chart-in_650ms_ease-out]"
              style={{
                background: wedges ? `conic-gradient(${wedges})` : '#486f70',
              }}
            >
              <span className="grid size-24 place-items-center rounded-full bg-ink px-1 text-center text-xs font-bold">
                {money(vtotal)}
              </span>
            </div>
            <div className="grid w-full flex-1 gap-1.5">
              {amounts.map((x) => (
                <button
                  className="flex min-h-11 items-center gap-2 rounded border border-[#83a8a1] px-2 text-left font-bold"
                  key={x.m}
                  aria-pressed={!hidden.includes(x.m)}
                  onClick={() => toggle(x.m)}
                >
                  <i
                    className="size-3 shrink-0 rounded"
                    style={{ background: x.c }}
                  />
                  {x.m} · {money(x.n)}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
      <p className="mt-3 min-h-6 font-bold" role="status">
        {tip}
      </p>
    </>
  );
}
