import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { day, formatDate, money } from '../lib/domain';
import type { Desk, FinanceEntry } from '../types';
import {
  Field,
  Heading,
  input,
  Modal,
  panel,
  primary,
  secondary,
} from '../components/ui/primitives';
import { Icon } from '../components/visual/Icon';

const expenseCategories = [
  'BBM / Solar',
  'Tol & Parkir',
  'Perawatan Armada',
  'Uang Makan & Kru',
  'Operasional Kantor',
  'Lainnya',
];

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ExpenseUpload(d: Desk) {
  const [date, setDate] = useState(d.date || day());
  const [category, setCategory] = useState(expenseCategories[0]);
  const [tripId, setTripId] = useState(d.trip?.id ?? '');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState('');
  const [dragging, setDragging] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [zoomEntry, setZoomEntry] = useState<FinanceEntry | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMsg({ ok: false, text: 'Bukti nota harus berupa file gambar (JPG, PNG, WEBP).' });
      return;
    }
    try {
      const dataUrl = await compressImage(file);
      setPreview(dataUrl);
      setFileName(file.name);
      setMsg(null);
    } catch (err) {
      setMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal memproses gambar.',
      });
    }
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleFile(e.target.files?.[0]);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setMsg({ ok: false, text: 'Masukkan nominal pengeluaran yang valid.' });
      return;
    }
    if (!description.trim()) {
      setMsg({ ok: false, text: 'Masukkan keterangan pengeluaran.' });
      return;
    }
    if (!preview) {
      setMsg({ ok: false, text: 'Unggah foto struk atau nota pengeluaran terlebih dahulu.' });
      return;
    }

    const entry: FinanceEntry = {
      id: `EXP-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      date,
      type: 'Pengeluaran',
      category,
      description: description.trim(),
      amount: num,
      branch: d.branch,
      tripId: tripId || undefined,
      receiptImage: preview,
      receiptFileName: fileName,
      submittedBy: `${d.agent} (${d.role})`,
      status: d.role === 'Admin' || d.role === 'Bendahara' ? 'Disetujui' : 'Menunggu',
      createdAt: Date.now(),
    };

    d.change(
      (s) => ({ ...s, finance: [entry, ...s.finance] }),
      `Upload pengeluaran ${entry.category} ${money(entry.amount)}`,
    );

    setAmount('');
    setDescription('');
    setPreview('');
    setFileName('');
    if (fileRef.current) fileRef.current.value = '';
    setMsg({
      ok: true,
      text: `Pengeluaran ${entry.id} berhasil diunggah (${entry.status}).`,
    });
  };

  const myExpenses = d.state.finance.filter(
    (f) => f.type === 'Pengeluaran' && f.branch === d.branch,
  );

  return (
    <>
      <Heading title="Upload Pengeluaran" />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
        {/* Form Upload */}
        <form className={`${panel} grid gap-3.5 self-start`} onSubmit={submit}>
          <h2 className="text-xl font-extrabold">Form Laporan Pengeluaran</h2>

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
            <Field label="Kategori Pengeluaran">
              <select
                className={input}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {expenseCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Armada / Jadwal (Opsional)">
              <select
                className={input}
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
              >
                <option value="">Umum / Non-Armada</option>
                {d.trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.bus} · {t.time} WIB
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Nominal (Rp)">
              <input
                type="number"
                min={1000}
                step={500}
                placeholder="150000"
                className={input}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </Field>
          </div>

          <Field label="Keterangan Pengeluaran">
            <input
              className={input}
              placeholder="Contoh: Isi solar 30L di SPBU Pandaan"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </Field>

          <div className="grid gap-1.5">
            <span className="font-bold">Foto Struk / Nota Pengeluaran</span>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`grid place-items-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition ${
                dragging
                  ? 'border-action bg-teal-50'
                  : 'border-rule bg-paper/60 hover:border-action'
              }`}
            >
              {preview ? (
                <div className="grid w-full gap-2">
                  <img
                    src={preview}
                    alt="Pratinjau nota pengeluaran"
                    className="mx-auto max-h-48 rounded-lg border-[1.5px] border-rule object-contain"
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-bold text-ink">{fileName}</span>
                    <button
                      type="button"
                      className="font-extrabold text-rose-700 hover:underline"
                      onClick={() => {
                        setPreview('');
                        setFileName('');
                      }}
                    >
                      Ganti gambar
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="grid size-11 place-items-center rounded-full bg-white border-[1.5px] border-rule text-action">
                    <Icon name="upload" size={20} />
                  </span>
                  <p className="text-xs font-bold text-ink">
                    Seret foto nota ke sini atau klik untuk memilih file
                  </p>
                  <button
                    type="button"
                    className={secondary}
                    onClick={() => fileRef.current?.click()}
                  >
                    Pilih Foto Nota
                  </button>
                </>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFileChange}
              />
            </div>
          </div>

          {msg && (
            <p
              role="status"
              className={`rounded-lg border-[1.5px] px-3 py-2 text-xs font-bold ${
                msg.ok
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                  : 'border-[#d48c82] bg-[#fff0eb] text-[#80271d]'
              }`}
            >
              {msg.text}
            </p>
          )}

          <button className={primary}>
            <Icon name="upload" size={18} /> Kirim Laporan Pengeluaran
          </button>
        </form>

        {/* Expense History */}
        <section className={panel}>
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold">Riwayat Pengeluaran Cabang {d.branch}</h2>
              <p className="text-xs text-muted">
                {myExpenses.length} laporan tercatat · otomatis masuk ke rekap Admin
              </p>
            </div>
          </div>

          {myExpenses.length === 0 ? (
            <p className="rounded-lg border-[1.5px] border-dashed border-rule p-6 text-center text-muted">
              Belum ada pengeluaran yang diunggah untuk cabang ini.
            </p>
          ) : (
            <div className="grid gap-3">
              {myExpenses.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-[1.5px] border-rule bg-paper/40 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-ink">{item.category}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-extrabold ${
                          item.status === 'Disetujui'
                            ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                            : item.status === 'Ditolak'
                              ? 'border-rose-400 bg-rose-100 text-rose-900'
                              : 'border-amber-400 bg-amber-100 text-amber-900'
                        }`}
                      >
                        {item.status}
                      </span>
                      {item.tripId && (
                        <span className="rounded border border-rule bg-white px-1.5 py-0.5 text-[11px] font-bold">
                          {item.tripId}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-ink">{item.description}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {formatDate(item.date)} · Oleh {item.submittedBy} · {item.id}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <strong className="font-display text-2xl font-bold text-rose-700">
                      -{money(item.amount)}
                    </strong>
                    {item.receiptImage && (
                      <button
                        type="button"
                        className={secondary}
                        onClick={() => setZoomEntry(item)}
                      >
                        <Icon name="image" size={16} /> Nota
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {zoomEntry && zoomEntry.receiptImage && (
        <Modal
          title={`Bukti Pengeluaran · ${zoomEntry.id}`}
          onClose={() => setZoomEntry(null)}
        >
          <img
            src={zoomEntry.receiptImage}
            alt={zoomEntry.description}
            className="w-full rounded-lg border-[1.5px] border-rule object-contain"
          />
          <div className="mt-3 grid gap-1 text-xs">
            <div>
              <b>Kategori:</b> {zoomEntry.category} · <b>Nominal:</b> {money(zoomEntry.amount)}
            </div>
            <div>
              <b>Keterangan:</b> {zoomEntry.description}
            </div>
            <div>
              <b>Pelapor:</b> {zoomEntry.submittedBy} · <b>Status:</b> {zoomEntry.status}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
