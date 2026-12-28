import { useEffect, useState, type FormEvent } from 'react';
import { money, route } from '../lib/domain';
import type { Desk, Trip } from '../types';
import {
  Field,
  Heading,
  input,
  panel,
  primary,
  secondary,
} from '../components/ui/primitives';

export function Fleet(d: Desk) {
  const createBlank = (branch: string): Trip => ({
    id: '',
    bus: '',
    time: '08.00',
    driver: '',
    crew: '',
    member: '',
    branch,
    layout: 4,
    fare: 65000,
  });

  const [form, setForm] = useState<Trip>(() => createBlank(d.branch));
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!editing) {
      setForm((f) => ({ ...f, branch: d.branch }));
    }
  }, [d.branch, editing]);

  const update = <K extends keyof Trip>(key: K, v: Trip[K]) =>
    setForm((f) => ({ ...f, [key]: v }));

  const save = (e: FormEvent) => {
    e.preventDefault();
    const time = (s: string) => {
      const [h, m] = s.split('.').map(Number);
      return h * 60 + m;
    };
    const item = {
      ...form,
      bus: form.bus.trim(),
      crew: form.crew.trim(),
      driver: form.driver.trim(),
      member: form.member.trim(),
    };
    if (
      !reason.trim() ||
      !item.bus ||
      !item.crew ||
      !item.driver ||
      !item.member ||
      !/^(?:[01]\d|2[0-3])\.[0-5]\d$/.test(item.time)
    ) {
      setMessage('Lengkapi data, format jam JJ.MM, dan alasan perubahan.');
      return;
    }
    const clash = d.state.trips.find(
      (t) =>
        t.id !== editing &&
        Math.min(
          Math.abs(time(t.time) - time(item.time)),
          1440 - Math.abs(time(t.time) - time(item.time)),
        ) < 120 &&
        [t.crew, t.driver, t.bus].some((v) =>
          [item.crew, item.driver, item.bus].some(
            (y) => y.toLowerCase() === v.toLowerCase(),
          ),
        ),
    );
    if (clash) {
      setMessage(
        `Bentrok penugasan dengan ${clash.bus} pukul ${clash.time}. Jeda minimum 120 menit.`,
      );
      return;
    }
    const existing = d.state.trips.find((t) => t.id === editing);
    if (
      editing &&
      d.state.tickets.some((t) => t.trip === editing && !t.cancelled) &&
      (item.reverse !== existing?.reverse || item.layout !== existing?.layout)
    ) {
      setMessage(
        'Rute dan konfigurasi tidak bisa diubah setelah penumpang terdaftar.',
      );
      return;
    }
    const id = editing || `SL-${crypto.randomUUID().slice(0, 5).toUpperCase()}`;
    d.change(
      (s) => ({
        ...s,
        trips: [
          ...s.trips.filter((t) => t.id !== editing),
          { ...item, id },
        ].sort((a, b) => a.time.localeCompare(b.time)),
      }),
      `Jadwal ${item.bus}: ${reason.trim()}`,
    );
    setForm(createBlank(d.branch));
    setReason('');
    setEditing('');
    setMessage('Jadwal, tarif, bus, dan kru tersimpan.');
  };

  return (
    <>
      <Heading
        title="Armada & Jadwal"
        description="Kelola penugasan, rute, konfigurasi kursi, dan tarif perjalanan."
      />
      <section className={`${panel} mb-4`}>
        <h2 className="mb-3 text-xl font-extrabold">
          Jadwal cabang {d.branch}
        </h2>
        {d.trips.length ? (
          d.trips.map((t) => (
            <div
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-2 border-t border-rule py-2"
            >
              <div>
                <b>
                  {t.time} · {t.bus} · {route(t)[0]} → {route(t)[3]}
                </b>
                <p>
                  {t.driver} / {t.crew} · {t.member} · {money(t.fare)}
                </p>
              </div>
              <button
                className={secondary}
                onClick={() => {
                  setEditing(t.id);
                  setForm(t);
                  setMessage('');
                }}
              >
                Edit jadwal
              </button>
            </div>
          ))
        ) : (
          <p className="text-muted">Belum ada jadwal di cabang ini.</p>
        )}
      </section>

      <form className={`${panel} grid gap-3 sm:grid-cols-2`} onSubmit={save}>
        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
          <h2 className="text-xl font-extrabold">
            {editing ? 'Edit jadwal' : 'Tambah jadwal'}
          </h2>
          {editing && (
            <button
              type="button"
              className={secondary}
              onClick={() => {
                setEditing('');
                setForm(createBlank(d.branch));
                setReason('');
                setMessage('');
              }}
            >
              Batal edit
            </button>
          )}
        </div>
        {(
          [
            ['bus', 'Kode bus'],
            ['time', 'Jam WIB (JJ.MM)'],
            ['driver', 'Sopir'],
            ['crew', 'Kondektur'],
            ['member', 'Anggota pemilik'],
          ] as const
        ).map(([key, label]) => (
          <Field key={key} label={label}>
            <input
              className={input}
              required
              value={form[key]}
              onChange={(e) => update(key, e.target.value)}
            />
          </Field>
        ))}
        <Field label="Tarif penuh (Rp)">
          <input
            className={input}
            type="number"
            min="1000"
            step="1000"
            required
            value={form.fare}
            onChange={(e) => update('fare', +e.target.value)}
          />
        </Field>
        <Field label="Rute">
          <select
            className={input}
            value={form.reverse ? '1' : '0'}
            onChange={(e) => update('reverse', e.target.value === '1')}
          >
            <option value="0">Malang → Surabaya</option>
            <option value="1">Surabaya → Malang</option>
          </select>
        </Field>
        <Field label="Susunan kursi">
          <select
            className={input}
            value={form.layout}
            onChange={(e) => update('layout', +e.target.value as 3 | 4)}
          >
            <option value="4">2+2</option>
            <option value="3">2+1</option>
          </select>
        </Field>
        <Field label="Alasan perubahan">
          <input
            className={input}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
          />
        </Field>
        <div className="flex items-end">
          <button className={primary}>Simpan jadwal</button>
        </div>
        {message && (
          <p role="status" className="sm:col-span-2 font-bold">
            {message}
          </p>
        )}
      </form>
    </>
  );
}
