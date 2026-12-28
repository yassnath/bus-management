import { useState } from 'react';
import { scopes, stops } from '../lib/constants';
import { capacity, day, formatDate, manifest, money, route } from '../lib/domain';
import type { Desk } from '../types';
import {
  Count,
  eyebrow,
  Heading,
  panel,
  primary,
  secondary,
  useChartProgress,
} from '../components/ui/primitives';
import { Icon } from '../components/visual/Icon';

const busColors = ['#0d9488', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899'];

export function DashboardOverview(d: Desk) {
  const [selectedDate, setSelectedDate] = useState(d.date || day());
  const [tip, setTip] = useState('');
  const anim = useChartProgress(850, selectedDate);

  const visibleTrips = d.role === 'Driver' ? d.trips : d.state.trips;

  const tickets = d.state.tickets.filter(
    (t) =>
      visibleTrips.some((x) => x.id === t.trip) &&
      (!selectedDate || t.date === selectedDate),
  );
  const activeTickets = tickets.filter((t) => !t.cancelled);
  const boarded = activeTickets.filter((t) =>
    ['Sudah Naik', 'Turun'].includes(t.status),
  );
  const financeForDate = d.state.finance.filter(
    (f) => (!selectedDate || f.date === selectedDate) && f.status === 'Disetujui',
  );
  const grossIncome = financeForDate
    .filter((f) => f.type === 'Pemasukan')
    .reduce((n, f) => n + f.amount, 0);
  const totalExpense = financeForDate
    .filter((f) => f.type === 'Pengeluaran')
    .reduce((n, f) => n + f.amount, 0);
  const netCash = grossIncome - totalExpense;
  const totalCapacity = visibleTrips.reduce((n, t) => n + capacity(t), 0);
  const avgOccupancy = totalCapacity
    ? Math.round((activeTickets.length / totalCapacity) * 100)
    : 0;
  const refundPending = activeTickets.filter((t) => t.refundRequested).length;

  // Per-stop boarding & alighting
  const stopStats = stops.map((name) => {
    const up = boarded.filter((t) => {
      const tr = d.state.trips.find((x) => x.id === t.trip);
      return tr && route(tr)[t.from] === name;
    }).length;
    const down = boarded.filter((t) => {
      const tr = d.state.trips.find((x) => x.id === t.trip);
      return tr && t.status === 'Turun' && route(tr)[t.to] === name;
    }).length;
    const planned = activeTickets.filter((t) => {
      const tr = d.state.trips.find((x) => x.id === t.trip);
      return tr && route(tr)[t.from] === name;
    }).length;
    return { name, up, down, planned };
  });
  const maxStop = Math.max(1, ...stopStats.flatMap((s) => [s.up, s.down, s.planned]));

  // Segment occupancy (animated from baseline 132)
  const segments = [0, 1, 2].map(
    (i) => activeTickets.filter((t) => t.from <= i && t.to > i).length,
  );
  const segCoords = segments.map((n, i) => {
    const x = 45 + i * 125;
    const targetY = 132 - (totalCapacity ? n / totalCapacity : 0) * 98;
    const y = 132 - (132 - targetY) * anim;
    return { x, y, n };
  });
  const segPoints = segCoords.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints = `45,132 ${segPoints} 295,132`;

  // Payment methods (animated donut sweep)
  const payMethods = [
    { name: 'QRIS', color: '#3b82f6', bg: 'bg-sky-500' },
    { name: 'Transfer', color: '#10b981', bg: 'bg-emerald-500' },
    { name: 'Tunai', color: '#f59e0b', bg: 'bg-amber-500' },
  ].map((m) => ({
    ...m,
    amount: activeTickets
      .filter((t) => t.method === m.name)
      .reduce((n, t) => n + t.amount, 0),
    count: activeTickets.filter((t) => t.method === m.name).length,
  }));
  const payTotal = payMethods.reduce((n, x) => n + x.amount, 0);
  const maxSweep = 360 * anim;
  let angle = 0;
  const donutSegments = payMethods
    .filter((x) => x.amount > 0)
    .map((x) => {
      const start = angle;
      const slice = (x.amount / Math.max(1, payTotal)) * maxSweep;
      angle += slice;
      return `${x.color} ${start}deg ${Math.max(start, angle - 2)}deg, #073b40 ${Math.max(
        start,
        angle - 2,
      )}deg ${angle}deg`;
    });
  if (maxSweep < 360 && donutSegments.length) {
    donutSegments.push(`#164e54 ${angle}deg 360deg`);
  }
  const donutGradient = donutSegments.join(', ');

  // Ticket status breakdown
  const statusRows = [
    { label: 'Sudah Naik', color: '#10b981', count: activeTickets.filter((t) => t.status === 'Sudah Naik').length },
    { label: 'Menunggu', color: '#f59e0b', count: activeTickets.filter((t) => t.status === 'Menunggu').length },
    { label: 'Turun', color: '#3b82f6', count: activeTickets.filter((t) => t.status === 'Turun').length },
    { label: 'Tidak Hadir', color: '#8b5cf6', count: activeTickets.filter((t) => t.status === 'Tidak Hadir').length },
    { label: 'Dibatalkan', color: '#f43f5e', count: tickets.filter((t) => t.cancelled).length },
  ];
  const statusTotal = Math.max(1, statusRows.reduce((n, x) => n + x.count, 0));

  const kpis = [
    {
      label: 'Total Penumpang',
      value: activeTickets.length,
      sub: `${boarded.length} sudah naik`,
      icon: 'users',
      badge: 'bg-teal-100 text-teal-700',
      format: String,
    },
    {
      label: 'Total Pemasukan',
      value: grossIncome,
      sub: `${financeForDate.filter((f) => f.type === 'Pemasukan').length} transaksi masuk`,
      icon: 'wallet',
      badge: 'bg-emerald-100 text-emerald-800',
      format: money,
    },
    {
      label: 'Total Pengeluaran',
      value: totalExpense,
      sub: `${financeForDate.filter((f) => f.type === 'Pengeluaran').length} transaksi keluar`,
      icon: 'upload',
      badge: 'bg-rose-100 text-rose-700',
      format: money,
    },
    {
      label: 'Total Saldo',
      value: netCash,
      sub: 'Saldo bersih',
      icon: 'chart',
      badge: 'bg-amber-100 text-amber-800',
      format: money,
    },
    {
      label: 'Okupansi Armada',
      value: avgOccupancy,
      sub: `${activeTickets.length}/${totalCapacity} kursi`,
      icon: 'bus',
      badge: 'bg-violet-100 text-violet-700',
      format: (n: number) => `${n}%`,
    },
    {
      label: 'Bukti Pembayaran',
      value: d.state.paymentDocs.length,
      sub: 'Dokumentasi gambar',
      icon: 'image',
      badge: 'bg-sky-100 text-sky-700',
      format: String,
    },
    /* Laporan Pengeluaran (dinonaktifkan sementara)
    {
      label: 'Laporan Pengeluaran',
      value: d.state.finance.filter((f) => f.type === 'Pengeluaran').length,
      sub: 'Menunggu verifikasi',
      icon: 'upload',
      badge: 'bg-orange-100 text-orange-700',
      format: String,
    },
    */
  ];

  const isUserRole = d.role === 'User';
  const userDocs = d.state.paymentDocs.filter((doc) =>
    doc.uploadedBy.toLowerCase().includes(d.agent.toLowerCase()),
  );
  const userTotalPaid = userDocs.reduce((n, doc) => n + doc.amount, 0);
  const userTickets = activeTickets.filter(
    (t) =>
      t.name.toLowerCase().includes(d.agent.toLowerCase()) ||
      t.agent.toLowerCase() === d.agent.toLowerCase(),
  );
  const expenses = d.state.finance.filter((f) => f.type === 'Pengeluaran');
  const approvedExpensesTotal = expenses
    .filter((f) => f.status === 'Disetujui')
    .reduce((n, f) => n + f.amount, 0);

  if (isUserRole) {
    const userKpis = [
      {
        label: 'Total Pembayaran Saya',
        value: userTotalPaid,
        sub: `${userDocs.length} bukti diunggah`,
        icon: 'wallet',
        badge: 'bg-emerald-100 text-emerald-800',
        format: money,
      },
      {
        label: 'Bukti Pembayaran',
        value: userDocs.length,
        sub: 'Dokumentasi terunggah',
        icon: 'image',
        badge: 'bg-sky-100 text-sky-700',
        format: String,
      },
      {
        label: 'Perjalanan Saya',
        value: userTickets.length,
        sub: userTickets[0]?.status ?? 'Belum ada jadwal',
        icon: 'bus',
        badge: 'bg-teal-100 text-teal-700',
        format: String,
      },
      {
        label: 'Total Pengeluaran',
        value: approvedExpensesTotal,
        sub: `${expenses.length} catatan pengeluaran`,
        icon: 'upload',
        badge: 'bg-rose-100 text-rose-700',
        format: money,
      },
    ];

    return (
      <>
        <Heading title={`Halo, ${d.agent}`}>
          <button className={primary} onClick={() => d.go('/dokumentasi')}>
            <Icon name="upload" size={18} /> Upload Bukti Bayar
          </button>
        </Heading>

        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {userKpis.map((k) => (
            <div
              key={k.label}
              className={`${panel} flex min-w-0 flex-col justify-between gap-2 transition hover:border-action`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold tracking-wide text-muted uppercase">
                  {k.label}
                </span>
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${k.badge}`}>
                  <Icon name={k.icon} size={17} />
                </span>
              </div>
              <div className="break-words font-display text-2xl leading-none font-bold text-ink sm:text-3xl">
                <Count value={k.value} format={k.format} />
              </div>
              <p className="text-xs font-semibold text-muted">{k.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className={panel}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">Bukti Pembayaran Saya</h2>
              <button
                className={`${secondary} min-h-9 px-3 text-xs`}
                onClick={() => d.go('/dokumentasi')}
              >
                Kelola bukti
              </button>
            </div>
            {userDocs.length ? (
              <div className="grid gap-2.5">
                {userDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center gap-3 rounded-lg border-[1.5px] border-rule bg-paper p-2.5"
                  >
                    <img
                      src={doc.imageData}
                      alt={doc.note}
                      className="size-14 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <b className="block truncate text-sm text-ink">
                        {money(doc.amount)} · {doc.method}
                      </b>
                      <span className="block truncate text-xs text-muted">
                        {doc.ticketCode} · {doc.note}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">
                Belum ada bukti pembayaran yang kamu unggah.
              </p>
            )}
          </section>

          <section className={panel}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">Data Pengeluaran Operasional</h2>
              <span className="text-xs font-bold text-muted">{expenses.length} catatan</span>
            </div>
            {expenses.length ? (
              <div className="overflow-x-auto rounded-lg border-[1.5px] border-rule">
                <table className="w-full min-w-[420px] border-collapse text-left text-xs">
                  <thead className="bg-paper text-ink">
                    <tr className="border-b-[1.5px] border-rule">
                      <th className="px-3 py-2 font-extrabold">Tanggal</th>
                      <th className="px-3 py-2 font-extrabold">Kategori &amp; Keterangan</th>
                      <th className="px-3 py-2 font-extrabold">Status</th>
                      <th className="px-3 py-2 text-right font-extrabold">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {expenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-paper/60">
                        <td className="px-3 py-2 whitespace-nowrap font-semibold">
                          {formatDate(exp.date)}
                        </td>
                        <td className="px-3 py-2">
                          <b className="text-ink">{exp.category}</b>
                          <div className="text-muted">{exp.description}</div>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-extrabold ${
                              exp.status === 'Disetujui'
                                ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                                : exp.status === 'Ditolak'
                                  ? 'border-rose-400 bg-rose-100 text-rose-900'
                                  : 'border-amber-400 bg-amber-100 text-amber-900'
                            }`}
                          >
                            {exp.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap font-bold text-rose-700">
                          -{money(exp.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-muted">Belum ada data pengeluaran tercatat.</p>
            )}
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <Heading title="Dashboard Analitik">
        <input
          type="date"
          aria-label="Tanggal ringkasan"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="min-h-11 w-full rounded-lg border-[1.5px] border-rule bg-white px-3 font-bold text-ink focus:border-action focus:outline-none sm:w-auto"
        />
        {scopes[d.role].includes('/keberangkatan') && (
          <button className={secondary} onClick={() => d.go('/keberangkatan')}>
            <Icon name="board" size={18} className="text-sky-600" /> Keberangkatan
          </button>
        )}
        {scopes[d.role].includes('/penumpang') && (
          <button className={primary} onClick={() => d.go('/penumpang')}>
            <Icon name="users" size={18} /> Data Penumpang
          </button>
        )}
      </Heading>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <div
            key={k.label}
            className={`${panel} flex min-w-0 flex-col justify-between gap-2 transition hover:border-action`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold tracking-wide text-muted uppercase">
                {k.label}
              </span>
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-lg ${k.badge}`}
              >
                <Icon name={k.icon} size={17} />
              </span>
            </div>
            <div className="break-words font-display text-2xl leading-none font-bold text-ink sm:text-3xl">
              <Count value={k.value} format={k.format} />
            </div>
            <p className="text-xs font-semibold text-muted">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Main Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-2 [animation:chart-in_650ms_ease-out]">
        {/* Chart 1: Arus Penumpang per Halte */}
        <section className={panel}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className={`${eyebrow} text-teal-700`}>Grafik 01</div>
              <h2 className="text-xl font-extrabold">Arus Penumpang per Halte</h2>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <i className="size-3 rounded bg-sky-500" /> Perkiraan
              </span>
              <span className="flex items-center gap-1.5">
                <i className="size-3 rounded bg-emerald-500" /> Sudah Naik
              </span>
              <span className="flex items-center gap-1.5">
                <i className="size-3 rounded bg-rose-500" /> Turun
              </span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {stopStats.map((s) => (
              <div key={s.name} className="grid justify-items-center">
                <div className="flex h-44 w-full max-w-28 items-end justify-center gap-1.5 border-b border-rule px-1 pb-1">
                  {[
                    { label: 'Perkiraan', val: s.planned, cls: 'bg-gradient-to-t from-sky-600 to-sky-400' },
                    { label: 'Sudah Naik', val: s.up, cls: 'bg-gradient-to-t from-emerald-600 to-teal-400' },
                    { label: 'Turun', val: s.down, cls: 'bg-gradient-to-t from-rose-600 to-pink-400' },
                  ].map((bar) => (
                    <button
                      key={bar.label}
                      type="button"
                      onClick={() => setTip(`${s.name} · ${bar.label}: ${bar.val} penumpang`)}
                      className="flex h-full flex-1 flex-col items-center justify-end"
                      aria-label={`${s.name} ${bar.label}: ${bar.val}`}
                    >
                      <span className="mb-0.5 text-[11px] font-extrabold tabular-nums">
                        {bar.val}
                      </span>
                      <span
                        className={`w-full rounded-t-md transition-all duration-300 ${bar.cls}`}
                        style={{
                          height: `${Math.max(2, (bar.val / maxStop) * 82 * anim)}%`,
                        }}
                      />
                    </button>
                  ))}
                </div>
                <b className="mt-2 text-center text-xs">{s.name}</b>
              </div>
            ))}
          </div>
        </section>

        {/* Chart 2: Okupansi per Bus / Jadwal */}
        <section className={panel}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <div className={`${eyebrow} text-violet-700`}>Grafik 02</div>
              <h2 className="text-xl font-extrabold">Okupansi Armada per Jadwal</h2>
            </div>
            <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-extrabold text-violet-800">
              {visibleTrips.length} armada
            </span>
          </div>
          <div className="mt-4 grid gap-3.5">
            {visibleTrips.map((t, i) => {
              const count = manifest(d.state, t.id, selectedDate || day()).length;
              const cap = capacity(t);
              const pct = Math.min(100, Math.round((count / cap) * 100));
              const color = busColors[i % busColors.length];
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setTip(`${t.bus} (${route(t)[0]} → ${route(t)[3]}): ${count}/${cap} kursi (${pct}%)`)
                  }
                  className="grid gap-1.5 text-left"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>
                      <b className="text-sm text-ink">{t.bus}</b> · {t.time} WIB ·{' '}
                      <span className="text-muted">
                        {route(t)[0]} → {route(t)[3]}
                      </span>
                    </span>
                    <span className="font-extrabold tabular-nums" style={{ color }}>
                      {count}/{cap} ({pct}%)
                    </span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#eaebe3]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(pct * anim, 2)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Chart 3: Komposisi Pembayaran */}
        <section className="rounded-xl bg-gradient-to-br from-[#073b40] via-[#0a4a50] to-[#0d5c5a] p-5 text-white shadow-sm">
          <div className={`${eyebrow} text-amber`}>Grafik 03</div>
          <h2 className="mt-1 text-xl font-extrabold">Komposisi Metode Pembayaran</h2>
          <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:gap-6">
            <div
              role="img"
              aria-label={`Total pembayaran ${money(payTotal)}`}
              className="grid size-36 shrink-0 place-items-center rounded-full shadow-lg sm:size-40"
              style={{
                background: donutGradient
                  ? `conic-gradient(${donutGradient})`
                  : '#275458',
              }}
            >
              <span className="grid size-24 place-items-center rounded-full bg-[#073b40] px-2 text-center sm:size-26">
                <span className="text-[10px] font-bold tracking-wider text-[#9ee4d2] uppercase">
                  Total
                </span>
                <b className="text-xs font-extrabold">
                  <Count value={payTotal} format={money} />
                </b>
              </span>
            </div>
            <div className="grid w-full flex-1 gap-2">
              {payMethods.map((m) => {
                const pct = payTotal ? Math.round((m.amount / payTotal) * 100) : 0;
                return (
                  <div
                    key={m.name}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#2d6266] bg-[#0b474d] px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <i
                        className="size-3.5 shrink-0 rounded"
                        style={{ backgroundColor: m.color }}
                      />
                      <div>
                        <b className="block text-sm">{m.name}</b>
                        <span className="text-xs text-[#b7ded4]">
                          {m.count} penumpang
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <b className="block text-sm tabular-nums">{money(m.amount)}</b>
                      <span className="text-xs font-bold text-amber">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Chart 4: Okupansi Segmen & Status Tiket */}
        <section className={panel}>
          <div className={`${eyebrow} text-sky-700`}>Grafik 04</div>
          <h2 className="mt-1 text-xl font-extrabold">
            Kurva Okupansi Segmen &amp; Status Penumpang
          </h2>
          <svg
            viewBox="0 0 340 154"
            className="mt-2 h-40 w-full"
            role="img"
            aria-label="Grafik area okupansi per segmen"
          >
            <defs>
              <linearGradient id="segArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.03" />
              </linearGradient>
              <linearGradient id="segStroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0d9488" />
                <stop offset="50%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
            <path
              d="M25 34h295m-295 49h295m-295 49h295"
              fill="none"
              stroke="#dedfd4"
              strokeDasharray="5 4"
            />
            <polygon points={areaPoints} fill="url(#segArea)" />
            <polyline
              points={segPoints}
              fill="none"
              stroke="url(#segStroke)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {segCoords.map(({ x: cx, y: cy, n }, i) => {
              const dotColor = ['#0d9488', '#3b82f6', '#8b5cf6'][i];
              return (
                <g key={i}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="7"
                    fill={dotColor}
                    stroke="#fffdf7"
                    strokeWidth="2.5"
                  />
                  <text
                    x={cx}
                    y={cy - 12}
                    textAnchor="middle"
                    fill="#073b40"
                    fontSize="11"
                    fontWeight="800"
                  >
                    {n}/{totalCapacity}
                  </text>
                  <text
                    x={cx}
                    y="148"
                    textAnchor="middle"
                    fill="#4a605e"
                    fontSize="10"
                    fontWeight="700"
                  >
                    Segmen {i + 1}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="mt-3 border-t border-rule pt-3">
            <p className="mb-2 text-xs font-extrabold text-muted uppercase">
              Distribusi Status Penumpang
            </p>
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#eaebe3]">
              {statusRows.map(
                (r) =>
                  r.count > 0 && (
                    <div
                      key={r.label}
                      title={`${r.label}: ${r.count}`}
                      style={{
                        width: `${(r.count / statusTotal) * 100 * anim}%`,
                        backgroundColor: r.color,
                      }}
                    />
                  ),
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold">
              {statusRows.map((r) => (
                <span key={r.label} className="flex items-center gap-1.5">
                  <i
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: r.color }}
                  />
                  {r.label}: <b>{r.count}</b>
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

      {tip && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-bold text-sky-900"
        >
          {tip}
        </p>
      )}

      {/* Laporan Keuangan: Arus Kas (dinonaktifkan sementara)
      <section className={`${panel} mt-5`}>
        ...
      </section>
      */}

      {/* Quick Summary Footer */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className={panel}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">Bukti Pembayaran Terbaru</h2>
            {scopes[d.role].includes('/dokumentasi') && (
              <button
                className={`${secondary} min-h-9 px-3 text-xs`}
                onClick={() => d.go('/dokumentasi')}
              >
                Kelola bukti
              </button>
            )}
          </div>
          {d.state.paymentDocs.length ? (
            <div className="grid gap-2">
              {d.state.paymentDocs.slice(0, 3).map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-3 rounded-lg border border-rule bg-paper p-2"
                >
                  <img
                    src={doc.imageData}
                    alt={doc.note}
                    className="size-12 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <b className="block truncate text-sm">
                      {doc.ticketCode} · {money(doc.amount)}
                    </b>
                    <span className="block truncate text-xs text-muted">
                      {doc.method} · {doc.note}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">
              Belum ada dokumentasi pembayaran yang diunggah.
            </p>
          )}
        </section>

        <section className={panel}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">Aktivitas & Audit Terbaru</h2>
            {scopes[d.role].includes('/laporan') && (
              <button
                className={`${secondary} min-h-9 px-3 text-xs`}
                onClick={() => d.go('/laporan')}
              >
                Laporan lengkap
              </button>
            )}
          </div>
          {d.state.audit.length ? (
            <div className="grid gap-2">
              {d.state.audit.slice(0, 4).map((a, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-2 border-t border-rule pt-2 text-xs first:border-t-0 first:pt-0"
                >
                  <div>
                    <b className="text-ink">{a.who}</b>
                    <p className="text-muted">{a.reason}</p>
                  </div>
                  <span className="shrink-0 text-muted">
                    {new Date(a.at).toLocaleTimeString('id-ID', {
                      timeZone: 'Asia/Jakarta',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">
              Belum ada aktivitas perubahan yang tercatat.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
