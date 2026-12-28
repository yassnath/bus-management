import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { formatDateTime, money } from '../lib/domain';
import type { Desk, PaymentDoc } from '../types';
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

export function PaymentDocs(d: Desk) {
  const [ticketCode, setTicketCode] = useState('');
  const [method, setMethod] = useState('QRIS');
  const [amount, setAmount] = useState('65000');
  const [note, setNote] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [search, setSearch] = useState('');
  const [zoomDoc, setZoomDoc] = useState<PaymentDoc | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const branchTickets = d.state.tickets.filter((t) =>
    d.trips.some((x) => x.id === t.trip),
  );

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMsg({
        ok: false,
        text: 'File harus berupa gambar (JPG, JPEG, PNG, WEBP, GIF, BMP).',
      });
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

  const onTicketPick = (code: string) => {
    setTicketCode(code);
    const found = branchTickets.find((t) => t.code === code);
    if (found) {
      setMethod(found.method);
      setAmount(String(found.amount));
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!preview) {
      setMsg({
        ok: false,
        text: 'Pilih atau seret file gambar bukti pembayaran terlebih dahulu.',
      });
      return;
    }
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setMsg({ ok: false, text: 'Masukkan nominal pembayaran yang valid.' });
      return;
    }
    const matched = branchTickets.find(
      (t) => t.code.toLowerCase() === ticketCode.trim().toLowerCase(),
    );
    const doc: PaymentDoc = {
      id: `DOC-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      ticketCode: matched?.code ?? (ticketCode.trim().toUpperCase() || 'UMUM'),
      booking: matched?.booking ?? '-',
      amount: num,
      method,
      note: note.trim() || 'Dokumentasi pembayaran transfer/tunai',
      imageData: preview,
      fileName: fileName || 'bukti-bayar.jpg',
      uploadedBy: `${d.agent} (${d.role})`,
      uploadedAt: Date.now(),
    };
    d.change(
      (s) => ({ ...s, paymentDocs: [doc, ...s.paymentDocs] }),
      `Unggah bukti pembayaran ${doc.id} (${doc.ticketCode})`,
    );
    setTicketCode('');
    setNote('');
    setFileName('');
    setPreview('');
    if (fileRef.current) fileRef.current.value = '';
    setMsg({
      ok: true,
      text: `Bukti pembayaran ${doc.id} berhasil disimpan.`,
    });
  };

  const q = search.trim().toLowerCase();
  const docs = d.state.paymentDocs.filter(
    (doc) =>
      !q ||
      [doc.id, doc.ticketCode, doc.booking, doc.method, doc.note, doc.fileName].some(
        (v) => v.toLowerCase().includes(q),
      ),
  );

  return (
    <>
      <Heading title="Upload Bukti Pembayaran" />

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_1.15fr]">
        {/* Upload Form */}
        <form className={`${panel} grid gap-4`} onSubmit={submit}>
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-lg bg-sky-100 text-sky-700">
              <Icon name="upload" size={18} />
            </span>
            <h2 className="text-xl font-extrabold">Unggah Bukti Gambar</h2>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click();
            }}
            className={`grid min-h-48 cursor-pointer place-items-center rounded-xl border-2 border-dashed p-5 text-center transition ${
              dragging
                ? 'border-sky-500 bg-sky-50'
                : 'border-[#aabbb2] bg-[#faf8ef] hover:border-action hover:bg-[#f2f7f3]'
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp"
              className="sr-only"
              onChange={onFileChange}
            />
            {preview ? (
              <div className="grid w-full justify-items-center gap-2">
                <img
                  src={preview}
                  alt="Pratinjau bukti pembayaran"
                  className="max-h-56 rounded-lg border border-rule object-contain shadow-sm"
                />
                <span className="text-xs font-bold text-action">
                  {fileName} · Klik untuk ganti gambar
                </span>
              </div>
            ) : (
              <div className="grid justify-items-center gap-2 text-muted">
                <span className="grid size-12 place-items-center rounded-full bg-amber-100 text-amber-800">
                  <Icon name="image" size={24} />
                </span>
                <b className="text-ink">
                  Seret & lepas gambar ke sini, atau klik untuk memilih file
                </b>
                <span className="text-xs">
                  Mendukung format IMG, JPG, JPEG, PNG, WEBP, GIF
                </span>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nama Penumpang / Referensi (opsional)">
              <input
                list="passenger-refs"
                className={input}
                placeholder="Contoh: Nadia Pratama / SL-071"
                value={ticketCode}
                onChange={(e) => onTicketPick(e.target.value)}
              />
              <datalist id="passenger-refs">
                {branchTickets.slice(0, 25).map((t) => (
                  <option key={t.code} value={t.name}>
                    {t.trip} · {t.seat}
                  </option>
                ))}
              </datalist>
            </Field>

            <Field label="Metode Pembayaran">
              <select
                className={input}
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option value="QRIS">QRIS</option>
                <option value="Transfer">Transfer</option>
                <option value="Tunai">Tunai</option>
              </select>
            </Field>
          </div>

          <Field label="Nominal Pembayaran (Rp)">
            <input
              type="number"
              min="1000"
              step="500"
              required
              className={input}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>

          <Field label="Catatan Dokumentasi">
            <input
              className={input}
              placeholder="Contoh: Bukti transfer BCA a.n. Budi"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>

          {msg && (
            <p
              role="status"
              className={`rounded-lg p-3 text-sm font-bold ${
                msg.ok
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {msg.text}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button className={primary}>
              <Icon name="check" size={18} /> Simpan Dokumentasi
            </button>
            {preview && (
              <button
                type="button"
                className={secondary}
                onClick={() => {
                  setPreview('');
                  setFileName('');
                  if (fileRef.current) fileRef.current.value = '';
                }}
              >
                Hapus Pratinjau
              </button>
            )}
          </div>
        </form>

        {/* Gallery List */}
        <section className={panel}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-lg bg-violet-100 text-violet-700">
                <Icon name="image" size={18} />
              </span>
              <h2 className="text-xl font-extrabold">
                Arsip Bukti Pembayaran ({docs.length})
              </h2>
            </div>
          </div>

          <div className="mb-4">
            <Field label="Cari nama penumpang, metode, atau catatan">
              <input
                className={input}
                placeholder="Cari dokumentasi..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Field>
          </div>

          {docs.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {docs.map((doc) => (
                <article
                  key={doc.id}
                  className="flex flex-col overflow-hidden rounded-xl border-[1.5px] border-rule bg-paper"
                >
                  <button
                    type="button"
                    onClick={() => setZoomDoc(doc)}
                    className="group relative aspect-[4/3] w-full overflow-hidden bg-ink/5"
                  >
                    <img
                      src={doc.imageData}
                      alt={doc.note}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                    <span className="absolute top-2 right-2 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-bold text-white">
                      {doc.method}
                    </span>
                  </button>
                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <b className="text-sm">{doc.ticketCode}</b>
                        <span className="font-extrabold text-emerald-700">
                          {money(doc.amount)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted line-clamp-2">
                        {doc.note}
                      </p>
                      <p className="mt-1 text-[11px] text-muted">
                        {doc.uploadedBy} · {formatDateTime(doc.uploadedAt)}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-rule pt-2">
                      <button
                        type="button"
                        className={`${secondary} min-h-9 px-2.5 text-xs`}
                        onClick={() => setZoomDoc(doc)}
                      >
                        Lihat penuh
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${doc.id}`}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        onClick={() =>
                          d.change(
                            (s) => ({
                              ...s,
                              paymentDocs: s.paymentDocs.filter(
                                (x) => x.id !== doc.id,
                              ),
                            }),
                            `Hapus dokumentasi pembayaran ${doc.id}`,
                          )
                        }
                      >
                        <Icon name="trash" size={14} /> Hapus
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-rule bg-paper/60 p-8 text-center text-muted">
              Belum ada dokumentasi pembayaran yang diunggah.
            </div>
          )}
        </section>
      </div>

      {zoomDoc && (
        <Modal
          title={`${zoomDoc.id} · ${zoomDoc.ticketCode}`}
          onClose={() => setZoomDoc(null)}
        >
          <img
            src={zoomDoc.imageData}
            alt={zoomDoc.note}
            className="w-full rounded-lg border border-rule object-contain"
          />
          <div className="mt-3 grid gap-1 text-sm">
            <p>
              <b>Nominal:</b> {money(zoomDoc.amount)} ({zoomDoc.method})
            </p>
            <p>
              <b>Catatan:</b> {zoomDoc.note}
            </p>
            <p className="text-xs text-muted">
              File: {zoomDoc.fileName} · Diunggah oleh {zoomDoc.uploadedBy}
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
