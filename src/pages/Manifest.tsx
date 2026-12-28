import { useState } from 'react';
import { manifest, route, stopKey } from '../lib/domain';
import type { Desk, Ticket } from '../types';
import { downloadCSV } from '../components/ui/csv';
import {
  Field,
  Heading,
  input,
  panel,
  secondary,
} from '../components/ui/primitives';
import { TripFilters } from '../components/ui/TripFilters';

export function Manifest(d: Desk) {
  const [q, setQ] = useState('');
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');

  const records = manifest(d.state, d.trip.id, d.date);
  const filtered = records.filter((t) =>
    [t.name, t.code, t.seat].some((s) =>
      s.toLowerCase().includes(q.trim().toLowerCase()),
    ),
  );
  const key = stopKey(d.trip.id, d.date, d.stop);
  const closed = d.state.closed.includes(key);
  const current = route(d.trip)[d.stop];

  const row = (t: Ticket, drop = false) => (
    <div
      key={t.code}
      className="flex flex-wrap items-center justify-between gap-2 border-t border-rule py-2"
    >
      <div>
        <b>
          {t.seat} · {t.name}
        </b>
        <p className="text-muted">
          {t.code} · {t.status}
        </p>
      </div>
      <div className="flex flex-wrap gap-1" data-no-print>
        <button className={secondary} onClick={() => d.ticket(t)}>
          Detail
        </button>
        {drop && t.status === 'Sudah Naik' && (
          <button
            className={secondary}
            onClick={() =>
              d.change(
                (s) => ({
                  ...s,
                  tickets: s.tickets.map((x) =>
                    x.code === t.code ? { ...x, status: 'Turun' } : x,
                  ),
                }),
                `Turun di ${current} · ${t.code}`,
              )
            }
          >
            Tandai turun
          </button>
        )}
        {!drop && t.status === 'Menunggu' && closed && (
          <button
            className={secondary}
            onClick={() =>
              d.change(
                (s) => ({
                  ...s,
                  tickets: s.tickets.map((x) =>
                    x.code === t.code && x.status === 'Menunggu'
                      ? { ...x, status: 'Tidak Hadir' }
                      : x,
                  ),
                }),
                `Tidak hadir di ${current} · ${t.code}`,
              )
            }
          >
            Tidak hadir
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <Heading
        title="Manifest Perjalanan"
        description="Daftar internal penumpang berdasarkan titik naik dan turun."
      >
        {['Admin', 'Koordinator', 'Driver'].includes(d.role) && (
          <div data-no-print className="flex flex-wrap gap-2">
            <button className={secondary} onClick={() => window.print()}>
              Cetak A4
            </button>
            {['Admin', 'Koordinator'].includes(d.role) && (
              <button
                className={secondary}
                onClick={() =>
                  downloadCSV('manifest.csv', [
                    ['Nama', 'Kode', 'Kursi', 'Naik', 'Turun', 'Status'],
                    ...filtered.map((t) => [
                      t.name,
                      t.code,
                      t.seat,
                      route(d.trip)[t.from],
                      route(d.trip)[t.to],
                      t.status,
                    ]),
                  ])
                }
              >
                Ekspor CSV
              </button>
            )}
          </div>
        )}
      </Heading>
      <TripFilters {...d} />
      <div
        data-no-print
        className={`${panel} mb-4 grid gap-3 sm:grid-cols-2`}
      >
        <Field label="Cari nama, kode atau kursi">
          <input
            className={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </Field>
        <div className="grid gap-2">
          <Field label="Alasan penutupan titik">
            <input
              disabled={closed}
              className={input}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
          <button
            disabled={closed}
            className={secondary}
            onClick={() => {
              if (!reason.trim()) {
                setMsg('Isi alasan penutupan titik.');
                return;
              }
              d.change(
                (s) => ({ ...s, closed: [...new Set([...s.closed, key])] }),
                `Tutup ${current}: ${reason.trim()}`,
              );
              setReason('');
              setMsg(
                'Titik ditutup. Penumpang yang masih menunggu dapat ditandai tidak hadir.',
              );
            }}
          >
            {closed ? 'Titik sudah ditutup' : 'Tutup titik naik'}
          </button>
          {msg && <p role="status">{msg}</p>}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {[false, true].map((drop) => {
          const subset = filtered.filter(
            (t) => (drop ? t.to : t.from) === d.stop,
          );
          return (
            <section className={panel} key={String(drop)}>
              <h2 className="mb-3 text-xl font-extrabold">
                {drop ? 'Turun' : 'Naik'} · {current} ({subset.length})
              </h2>
              {subset.length ? (
                subset.map((t) => row(t, drop))
              ) : (
                <p className="text-muted">Tidak ada penumpang yang cocok.</p>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
