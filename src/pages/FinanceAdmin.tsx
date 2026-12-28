import { useState, type FormEvent } from 'react';
import { downloadCSV } from '../components/ui/csv';
import {
  Count,
  Field,
  Heading,
  input,
  Modal,
  panel,
  primary,
  secondary,
} from '../components/ui/primitives';
import { Icon } from '../components/visual/Icon';
import { day, formatDate, money } from '../lib/domain';
import type { Desk, FinanceEntry, FinanceStatus, FinanceType } from '../types';

const incomeCategories = ['Setoran Angkutan', 'Sewa & Carter', 'Paket & Kargo', 'Setoran Lain', 'Pendapatan Lainnya'];
const expenseCategories = [
  'BBM / Solar',
  'Tol & Parkir',
  'Perawatan Armada',
  'Uang Makan & Kru',
  'Operasional Kantor',
  'Lainnya',
];

export function FinanceAdmin(d: Desk) {
  const [filterType, setFilterType] = useState<'Semua' | FinanceType>('Semua');
  const [filterStatus, setFilterStatus] = useState<'Semua' | FinanceStatus>('Semua');
  const [filterBranch, setFilterBranch] = useState<'Semua' | 'Malang' | 'Surabaya'>('Semua');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [zoomEntry, setZoomEntry] = useState<FinanceEntry | null>(null);

  // Form state for manual Admin entry
  const [type, setType] = useState<FinanceType>('Pemasukan');
  const [category, setCategory] = useState(incomeCategories[0]);
  const [date, setDate] = useState(d.date || day());
  const [branch, setBranch] = useState(d.branch || 'Malang');
  const [tripId, setTripId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const allRows = [...d.state.finance].sort((a, b) =>
    b.date.localeCompare(a.date) || b.createdAt - a.createdAt,
  );

  const q = search.trim().toLowerCase();
  const filtered = allRows.filter(
    (r) =>
      (filterType === 'Semua' || r.type === filterType) &&
      (filterStatus === 'Semua' || r.status === filterStatus) &&
      (filterBranch === 'Semua' || r.branch === filterBranch) &&
      (!q ||
        [r.id, r.category, r.description, r.submittedBy, r.tripId ?? ''].some((v) =>
          v.toLowerCase().includes(q),
        )),
  );

  // Totals (Approved only for accurate balance)
  const totalPemasukan = allRows
    .filter((r) => r.type === 'Pemasukan' && r.status === 'Disetujui')
    .reduce((n, r) => n + r.amount, 0);
  const totalPengeluaran = allRows
    .filter((r) => r.type === 'Pengeluaran' && r.status === 'Disetujui')
    .reduce((n, r) => n + r.amount, 0);
  const pendingExpenseCount = d.state.finance.filter(
    (r) => r.type === 'Pengeluaran' && r.status === 'Menunggu',
  ).length;
  const saldoBersih = totalPemasukan - totalPengeluaran;

  const updateStatus = (id: string, status: FinanceStatus) => {
    d.change(
      (s) => ({
        ...s,
        finance: s.finance.map((f) => (f.id === id ? { ...f, status } : f)),
      }),
      `Status transaksi ${id} diubah ke ${status}`,
    );
  };

  const removeEntry = (id: string) => {
    d.change(
      (s) => ({
        ...s,
        finance: s.finance.filter((f) => f.id !== id),
      }),
      `Hapus transaksi keuangan ${id}`,
    );
  };

  const submitManual = (e: FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0 || !description.trim()) return;
    const entry: FinanceEntry = {
      id: `${type === 'Pemasukan' ? 'INC' : 'EXP'}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      date,
      type,
      category,
      description: description.trim(),
      amount: num,
      branch,
      tripId: tripId || undefined,
      submittedBy: `${d.agent} (${d.role})`,
      status: 'Disetujui',
      createdAt: Date.now(),
    };
    d.change(
      (s) => ({ ...s, finance: [entry, ...s.finance] }),
      `Catat ${type} ${category} ${money(num)}`,
    );
    setAmount('');
    setDescription('');
    setShowAdd(false);
  };

  const exportCsv = () => {
    const header = [
      'ID',
      'Tanggal',
      'Tipe',
      'Kategori',
      'Cabang',
      'Armada',
      'Keterangan',
      'Pelapor',
      'Status',
      'Nominal',
    ];
    const lines = filtered.map((r) => [
      r.id,
      formatDate(r.date),
      r.type,
      r.category,
      r.branch,
      r.tripId ?? '-',
      r.description,
      r.submittedBy,
      r.status,
      String(r.type === 'Pengeluaran' ? -r.amount : r.amount),
    ]);
    downloadCSV(`pemasukan-pengeluaran-${day()}.csv`, [header, ...lines]);
  };

  return (
    <>
      <Heading title="Pemasukan & Pengeluaran">
        <button type="button" className={secondary} onClick={exportCsv}>
          Export CSV
        </button>
        <button
          type="button"
          className={primary}
          onClick={() => {
            setType('Pemasukan');
            setCategory(incomeCategories[0]);
            setShowAdd(true);
          }}
        >
          + Catat Transaksi
        </button>
      </Heading>

      {/* Summary KPIs */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={panel}>
          <span className="text-xs font-extrabold uppercase tracking-wide text-muted">
            Total Pemasukan (Disetujui)
          </span>
          <div className="mt-1 font-display text-3xl font-bold text-emerald-700">
            <Count value={totalPemasukan} format={money} />
          </div>
          <p className="mt-1 text-xs font-semibold text-muted">
            Setoran angkutan, carter &amp; lainnya
          </p>
        </div>

        <div className={panel}>
          <span className="text-xs font-extrabold uppercase tracking-wide text-muted">
            Total Pengeluaran (Disetujui)
          </span>
          <div className="mt-1 font-display text-3xl font-bold text-rose-700">
            <Count value={totalPengeluaran} format={money} />
          </div>
          <p className="mt-1 text-xs font-semibold text-muted">
            BBM, tol, perawatan &amp; operasional
          </p>
        </div>

        <div className={panel}>
          <span className="text-xs font-extrabold uppercase tracking-wide text-muted">
            Saldo Bersih
          </span>
          <div
            className={`mt-1 font-display text-3xl font-bold ${
              saldoBersih >= 0 ? 'text-ink' : 'text-rose-700'
            }`}
          >
            <Count value={saldoBersih} format={money} />
          </div>
          <p className="mt-1 text-xs font-semibold text-muted">
            Masuk otomatis ke Dashboard
          </p>
        </div>

        <div className={panel}>
          <span className="text-xs font-extrabold uppercase tracking-wide text-muted">
            Menunggu Verifikasi
          </span>
          <div className="mt-1 font-display text-3xl font-bold text-amber-700">
            <Count value={pendingExpenseCount} />
          </div>
          <p className="mt-1 text-xs font-semibold text-muted">
            Laporan pengeluaran dari staf
          </p>
        </div>
      </div>

      {/* Filters */}
      <section className={`${panel} mb-5`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Cari transaksi">
            <input
              className={input}
              placeholder="ID, kategori, keterangan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Field>
          <Field label="Tipe">
            <select
              className={input}
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'Semua' | FinanceType)}
            >
              <option value="Semua">Semua Tipe</option>
              <option value="Pemasukan">Pemasukan</option>
              <option value="Pengeluaran">Pengeluaran</option>
            </select>
          </Field>
          <Field label="Status">
            <select
              className={input}
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'Semua' | FinanceStatus)}
            >
              <option value="Semua">Semua Status</option>
              <option value="Disetujui">Disetujui</option>
              <option value="Menunggu">Menunggu</option>
              <option value="Ditolak">Ditolak</option>
            </select>
          </Field>
          <Field label="Cabang">
            <select
              className={input}
              value={filterBranch}
              onChange={(e) =>
                setFilterBranch(e.target.value as 'Semua' | 'Malang' | 'Surabaya')
              }
            >
              <option value="Semua">Semua Cabang</option>
              <option value="Malang">Malang</option>
              <option value="Surabaya">Surabaya</option>
            </select>
          </Field>
        </div>
      </section>

      {/* Main Finance Table */}
      <section className={panel}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Tabel Pemasukan &amp; Pengeluaran</h2>
          <span className="text-xs font-bold text-muted">{filtered.length} baris</span>
        </div>

        <div className="overflow-x-auto rounded-lg border-[1.5px] border-rule">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
            <thead className="bg-paper text-ink">
              <tr className="border-b-[1.5px] border-rule">
                <th className="px-3 py-3 font-extrabold">Tanggal &amp; ID</th>
                <th className="px-3 py-3 font-extrabold">Tipe</th>
                <th className="px-3 py-3 font-extrabold">Kategori &amp; Keterangan</th>
                <th className="px-3 py-3 font-extrabold">Cabang</th>
                <th className="px-3 py-3 font-extrabold">Pelapor</th>
                <th className="px-3 py-3 font-extrabold">Status</th>
                <th className="px-3 py-3 text-right font-extrabold">Nominal</th>
                <th className="px-3 py-3 text-right font-extrabold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted">
                    Tidak ada transaksi yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const isSystemTicket = r.id.startsWith('TKT-');
                  return (
                    <tr key={`${r.id}-${r.date}`} className="hover:bg-paper/60">
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="font-bold text-ink">{formatDate(r.date)}</div>
                        <div className="text-xs text-muted">{r.id}</div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${
                            r.type === 'Pemasukan'
                              ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                              : 'border-rose-400 bg-rose-100 text-rose-900'
                          }`}
                        >
                          {r.type}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-extrabold text-ink">
                          {r.category}{' '}
                          {r.tripId && (
                            <span className="ml-1 rounded border border-rule bg-paper px-1.5 py-0.5 text-[11px] font-bold">
                              {r.tripId}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted">{r.description}</div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-semibold">{r.branch}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-xs font-semibold">
                        {r.submittedBy}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-extrabold ${
                            r.status === 'Disetujui'
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                              : r.status === 'Ditolak'
                                ? 'border-rose-400 bg-rose-50 text-rose-800'
                                : 'border-amber-400 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right whitespace-nowrap font-display text-lg font-bold ${
                          r.type === 'Pemasukan' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {r.type === 'Pemasukan' ? '+' : '-'}
                        {money(r.amount)}
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {r.receiptImage && (
                            <button
                              type="button"
                              className="rounded-lg border-[1.5px] border-rule bg-white px-2 py-1 text-xs font-bold hover:border-action"
                              onClick={() => setZoomEntry(r)}
                            >
                              Bukti
                            </button>
                          )}
                          {!isSystemTicket && r.status === 'Menunggu' && (
                            <>
                              <button
                                type="button"
                                className="rounded-lg border-[1.5px] border-emerald-500 bg-emerald-50 px-2 py-1 text-xs font-extrabold text-emerald-900 hover:bg-emerald-100"
                                onClick={() => updateStatus(r.id, 'Disetujui')}
                              >
                                Setujui
                              </button>
                              <button
                                type="button"
                                className="rounded-lg border-[1.5px] border-rose-400 bg-rose-50 px-2 py-1 text-xs font-extrabold text-rose-900 hover:bg-rose-100"
                                onClick={() => updateStatus(r.id, 'Ditolak')}
                              >
                                Tolak
                              </button>
                            </>
                          )}
                          {!isSystemTicket && (
                            <button
                              type="button"
                              aria-label={`Hapus ${r.id}`}
                              className="rounded-lg border-[1.5px] border-rule bg-white p-1.5 text-rose-700 hover:border-rose-400 hover:bg-rose-50"
                              onClick={() => removeEntry(r.id)}
                            >
                              <Icon name="trash" size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showAdd && (
        <Modal title="Catat Pemasukan / Pengeluaran" onClose={() => setShowAdd(false)}>
          <form className="grid gap-3" onSubmit={submitManual}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tipe Transaksi">
                <select
                  className={input}
                  value={type}
                  onChange={(e) => {
                    const next = e.target.value as FinanceType;
                    setType(next);
                    setCategory(
                      next === 'Pemasukan' ? incomeCategories[0] : expenseCategories[0],
                    );
                  }}
                >
                  <option value="Pemasukan">Pemasukan</option>
                  <option value="Pengeluaran">Pengeluaran</option>
                </select>
              </Field>
              <Field label="Kategori">
                <select
                  className={input}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {(type === 'Pemasukan' ? incomeCategories : expenseCategories).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tanggal">
                <input
                  type="date"
                  className={input}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </Field>
              <Field label="Cabang">
                <select
                  className={input}
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                >
                  <option value="Malang">Malang</option>
                  <option value="Surabaya">Surabaya</option>
                </select>
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Armada (Opsional)">
                <select
                  className={input}
                  value={tripId}
                  onChange={(e) => setTripId(e.target.value)}
                >
                  <option value="">Umum</option>
                  {d.state.trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.bus} · {t.branch}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Nominal (Rp)">
                <input
                  type="number"
                  min={1000}
                  step={500}
                  className={input}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </Field>
            </div>
            <Field label="Keterangan">
              <input
                className={input}
                placeholder="Uraian singkat transaksi"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </Field>
            <button className={primary}>Simpan ke Tabel Keuangan</button>
          </form>
        </Modal>
      )}

      {zoomEntry && zoomEntry.receiptImage && (
        <Modal
          title={`Bukti Nota · ${zoomEntry.id}`}
          onClose={() => setZoomEntry(null)}
        >
          <img
            src={zoomEntry.receiptImage}
            alt={zoomEntry.description}
            className="w-full rounded-lg border-[1.5px] border-rule object-contain"
          />
          <p className="mt-3 text-xs text-muted">
            {zoomEntry.category} · {money(zoomEntry.amount)} · {zoomEntry.description}
          </p>
        </Modal>
      )}
    </>
  );
}
