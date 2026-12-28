import { useEffect, useRef, useState } from 'react';
import { applyScan, manifest, route, scanError, syncScans } from '../lib/domain';
import type { Desk } from '../types';
import {
  Field,
  Heading,
  input,
  panel,
  primary,
  secondary,
} from '../components/ui/primitives';
import { TripFilters } from '../components/ui/TripFilters';
import { Icon } from '../components/visual/Icon';

type Detector = {
  detect: (video: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
};

export function Boarding(d: Desk) {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [offline, setOffline] = useState(false);
  const [camera, setCamera] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const ref = useRef<HTMLVideoElement>(null);

  const queued = offline || !d.online;
  const tripId = d.trip.id;

  const scan = (raw: string) => {
    const id = raw.trim().toUpperCase();
    const error = scanError(d.state, id, tripId, d.date, d.stop);
    if (error) {
      setResult({ ok: false, text: error });
      return;
    }
    const t = d.state.tickets.find((x) => x.code === id)!;
    d.change(
      (s) =>
        applyScan(
          s,
          { code: id, trip: tripId, date: d.date, stop: d.stop },
          queued,
        ),
      `${queued ? 'Antrekan pemindaian' : 'Validasi naik'} ${id}`,
    );
    setCode('');
    setResult({
      ok: true,
      text: `Kursi ${t.seat} · turun di ${route(d.trip)[t.to]}${
        queued ? ' · menunggu sinkronisasi' : ' · berhasil naik'
      }`,
    });
  };

  const scanRef = useRef(scan);
  scanRef.current = scan;

  useEffect(() => {
    if (queued || !d.state.pending.length) return;
    d.change(syncScans, 'Sinkronisasi pemindaian tertunda');
  }, [queued, d.state.pending.length]);

  useEffect(() => {
    if (!camera) return;
    const C = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
      }
    ).BarcodeDetector;
    if (!C || !navigator.mediaDevices) {
      setCameraError(
        'Pemindai kamera tidak didukung. Masukkan kode manual.',
      );
      setCamera(false);
      return;
    }
    let ended = false;
    let stream: MediaStream | undefined;
    let frame = 0;
    const detector = new C({ formats: ['qr_code'] });

    const tick = async () => {
      if (ended || !ref.current) return;
      try {
        const results = await detector.detect(ref.current);
        if (results.length && !ended) {
          scanRef.current(results[0].rawValue);
          setCamera(false);
          return;
        }
      } catch {
        // wait for video
      }
      if (!ended) frame = requestAnimationFrame(tick);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' } } })
      .then(async (s) => {
        if (ended) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (ref.current) {
          ref.current.srcObject = s;
          await ref.current.play();
          frame = requestAnimationFrame(tick);
        }
      })
      .catch(() => {
        if (!ended) {
          setCameraError('Kamera tidak dapat dibuka. Gunakan kode manual.');
          setCamera(false);
        }
      });

    return () => {
      ended = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [camera]);

  const records = manifest(d.state, tripId, d.date).filter(
    (t) => t.from === d.stop,
  );
  const waiting = records.filter(
    (t) =>
      t.status === 'Menunggu' &&
      !d.state.pending.some((p) => p.code === t.code),
  );

  return (
    <>
      <Heading
        title="Pindai Tiket"
        description="Validasi tiket pada perjalanan dan titik naik yang dipilih."
      />
      <div className="mx-auto max-w-2xl">
        <TripFilters {...d} />
        <section className={panel}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <b>
              {
                records.filter(
                  (t) => t.status === 'Sudah Naik' || t.status === 'Turun',
                ).length
              }{' '}
              / {records.length} sudah naik
            </b>
            <label className="flex min-h-11 items-center gap-2 font-bold">
              <input
                type="checkbox"
                checked={offline}
                onChange={(e) => setOffline(e.target.checked)}
              />{' '}
              Simulasi luring
            </label>
          </div>

          <div className="mb-4 grid min-h-40 place-items-center rounded-xl bg-ink p-4 text-center text-white">
            {camera ? (
              <>
                <video
                  ref={ref}
                  muted
                  playsInline
                  className="w-full rounded"
                  aria-label="Pratinjau kamera"
                />
                <button
                  className={`${primary} mt-2`}
                  onClick={() => setCamera(false)}
                >
                  Tutup kamera
                </button>
              </>
            ) : (
              <div>
                <Icon name="scan" size={40} />
                <button
                  className={`${primary} mt-2`}
                  onClick={() => {
                    setCameraError('');
                    setCamera(true);
                  }}
                >
                  Buka kamera
                </button>
              </div>
            )}
          </div>

          {cameraError && (
            <p role="status" className="mb-3">
              {cameraError}
            </p>
          )}

          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              scan(code);
            }}
          >
            <Field label="Kode tiket manual">
              <input
                className={input}
                placeholder="Contoh: SL-071-119"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                autoComplete="off"
              />
            </Field>
            <button className={primary}>Validasi tiket</button>
          </form>

          {waiting.length > 0 && (
            <div className="mt-4 border-t border-rule pt-3">
              <p className="mb-2 text-xs font-extrabold tracking-wide text-muted uppercase">
                Menunggu naik di titik ini ({waiting.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {waiting.slice(0, 6).map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    className={`${secondary} min-h-9 px-2.5 text-xs`}
                    onClick={() => setCode(t.code)}
                  >
                    {t.code} · {t.seat}
                  </button>
                ))}
              </div>
            </div>
          )}

          {result && (
            <p
              role="status"
              className={`mt-4 rounded-lg p-3 font-extrabold ${
                result.ok
                  ? 'bg-[#dbf2e7]'
                  : 'bg-[#fce1d8] text-[#803227]'
              }`}
            >
              {result.text}
            </p>
          )}

          <p className="mt-4 text-muted">
            {queued ? 'Pemeriksaan memakai manifest tersimpan.' : 'Terhubung.'}{' '}
            {d.state.pending.filter((p) => p.trip === tripId).length} pemindaian
            tertunda.
          </p>

          {d.state.conflicts.length > 0 && (
            <div className="mt-3 rounded bg-[#fce1d8] p-3" role="status">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b>Konflik sinkronisasi</b>
                <button
                  type="button"
                  className={`${secondary} min-h-8 px-2 text-xs`}
                  onClick={() =>
                    d.change((s) => ({ ...s, conflicts: [] }))
                  }
                >
                  Bersihkan log
                </button>
              </div>
              {d.state.conflicts.map((x, i) => (
                <p key={i}>{x}</p>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
