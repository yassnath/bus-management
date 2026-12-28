import type { State, Trip } from '../../types';
import { Field, input, panel } from './primitives';

export function RecordFilters({
  state,
  trips,
  date,
  setDate,
  bus,
  setBus,
  member,
  setMember,
  direction,
  setDirection,
}: {
  state: State;
  trips: Trip[];
  date: string;
  setDate: (s: string) => void;
  bus: string;
  setBus: (s: string) => void;
  member: string;
  setMember: (s: string) => void;
  direction: string;
  setDirection: (s: string) => void;
}) {
  return (
    <div className={`${panel} mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4`} data-no-print>
      <Field label="Tanggal perjalanan">
        <input
          className={input}
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </Field>
      <Field label="Rute">
        <select
          className={input}
          value={direction}
          onChange={(e) => setDirection(e.target.value)}
        >
          <option value="">Semua rute</option>
          <option value="0">Malang → Surabaya</option>
          <option value="1">Surabaya → Malang</option>
        </select>
      </Field>
      <Field label="Bus">
        <select className={input} value={bus} onChange={(e) => setBus(e.target.value)}>
          <option value="">Semua bus</option>
          {trips.map((t) => (
            <option key={t.id} value={t.id}>
              {t.bus}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Anggota pemilik">
        <select
          className={input}
          value={member}
          onChange={(e) => setMember(e.target.value)}
        >
          <option value="">Semua anggota</option>
          {[...new Set(state.trips.filter((t) => trips.includes(t)).map((t) => t.member))].map(
            (m) => (
              <option key={m}>{m}</option>
            ),
          )}
        </select>
      </Field>
    </div>
  );
}
