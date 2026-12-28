import { useState, type FormEvent } from 'react';
import { day, formatDate, money, route } from '../lib/domain';
import type { Desk, Ticket } from '../types';
import {
  Field,
  Heading,
  input,
  Modal,
  panel,
  primary,
  secondary,
} from '../components/ui/primitives';

export function PassengerList(d: Desk) {
  const [q, setQ] = useState('');
  const [date, setDate] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [tripId, setTripId] = useState(d.trip?.id ?? '');
  const [seat, setSeat] = useState('1A');
  const [method, setMethod] = useState('Transfer');

  const search = q.trim().toLowerCase();

  const found = d.state.tickets.filter(
    (t) =>
      d.trips.some((x) => x.id === t.trip) &&
      (!date || t.date === date) &&
      (!search ||
        [t.name, t.phone, t.seat, t.trip].some((v) =>
          v.toLowerCase().includes(search),
        )),
  );

  const addPassenger = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    const selectedTrip = d.state.trips.find((x) => x.id === tripId) ?? d.trip;
    const id = `${selectedTrip.id}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
    const entry: Ticket = {
      code: id,
      booking: `P-${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
      trip: selectedTrip.id,
      date: date || day(),
      seat: seat.trim().toUpperCase() || '1A',
      from: 0,
      to: 3,
      name: name.trim(),
      phone: phone.trim(),
      assistance: '',
      amount: selectedTrip.fare,
      method,
      agent: d.agent,
      shift: d.shift,
      status: 'Menunggu',
    };
    d.change(
      (s) => ({ ...s, tickets: [entry, ...s.tickets] }),
      `Catat penumpang ${entry.name} (${selectedTrip.id})`,
    );
    setName('');
    setPhone('');
    setShowAdd(false);
  };

  return (
    <>
      <Heading title="Data Penumpang">
        <button type="button" className={primary} onClick={() => setShowAdd(true)}>
          + Tambah Penumpang
        </button>
      </Heading>

      <section className={panel}>
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <Field label="Nama, telepon, kursi, atau kode armada">
            <input
              className={input}
              placeholder="Cari nama atau nomor HP..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </Field>
          <Field label="Tanggal perjalanan">
            <input
              type="date"
              max={day(new Date(Date.now() + 31536000000))}
              className={input}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </div>

        <p className="mb-2 font-bold">{found.length} penumpang tercatat</p>

        {found.length ? (
          <div className="divide-y divide-rule rounded-lg border-[1.5px] border-rule">
            {found.map((t) => {
              const trip = d.state.trips.find((x) => x.id === t.trip) ?? d.trip;
              return (
                <div
                  key={t.code}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3"
                >
                  <div>
                    <b className="text-ink">
                      {t.name} · Kursi {t.seat} ({trip.bus})
                    </b>
                    <p className="text-xs text-muted">
                      {t.phone.slice(0, 4)}••••{t.phone.slice(-3)} · {formatDate(t.date)}
                    </p>
                    <p className="text-xs font-semibold text-muted">
                      {route(trip)[t.from]} → {route(trip)[t.to]} · {t.method} ·{' '}
                      {money(t.amount)} ·{' '}
                      <span className="text-ink">
                        {t.cancelled ? 'Dibatalkan' : t.status}
                      </span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={secondary}
                      onClick={() =>
                        d.change(
                          (s) => ({
                            ...s,
                            tickets: s.tickets.map((x) =>
                              x.code === t.code
                                ? {
                                    ...x,
                                    status:
                                      x.status === 'Menunggu'
                                        ? 'Sudah Naik'
                                        : x.status === 'Sudah Naik'
                                          ? 'Turun'
                                          : 'Menunggu',
                                  }
                                : x,
                            ),
                          }),
                          `Ubah status penumpang ${t.name}`,
                        )
                      }
                    >
                      Ubah Status
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-muted">Tidak ada penumpang yang cocok.</p>
        )}
      </section>

      {showAdd && (
        <Modal title="Tambah Data Penumpang" onClose={() => setShowAdd(false)}>
          <form className="grid gap-3" onSubmit={addPassenger}>
            <Field label="Nama Penumpang">
              <input
                className={input}
                placeholder="Nama lengkap"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field label="No. Telepon">
              <input
                className={input}
                placeholder="0812..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Armada">
                <select
                  className={input}
                  value={tripId}
                  onChange={(e) => setTripId(e.target.value)}
                >
                  {d.trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.bus} ({t.time})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Kursi">
                <input
                  className={input}
                  value={seat}
                  onChange={(e) => setSeat(e.target.value)}
                  required
                />
              </Field>
              <Field label="Metode Bayar">
                <select
                  className={input}
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                >
                  <option value="Transfer">Transfer</option>
                  <option value="QRIS">QRIS</option>
                  <option value="Tunai">Tunai</option>
                </select>
              </Field>
            </div>
            <button className={primary}>Simpan Penumpang</button>
          </form>
        </Modal>
      )}
    </>
  );
}
