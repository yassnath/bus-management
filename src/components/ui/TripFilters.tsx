import { route } from '../../lib/domain';
import type { Desk } from '../../types';
import { Field, input } from './primitives';

export function TripFilters(d: Desk) {
  return (
    <div data-no-print className="mb-4 grid gap-3 sm:grid-cols-3">
      <Field label="Perjalanan">
        <select
          className={input}
          value={d.trip.id}
          onChange={(e) => d.selected(e.target.value)}
        >
          {d.trips.map((t) => (
            <option key={t.id} value={t.id}>
              {t.time} · {t.bus}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Tanggal">
        <input
          className={input}
          type="date"
          value={d.date}
          onChange={(e) => e.target.value && d.setDate(e.target.value)}
        />
      </Field>
      <Field label="Titik layanan">
        <select
          className={input}
          value={d.stop}
          onChange={(e) => d.setStop(+e.target.value)}
        >
          {route(d.trip).map((x, i) => (
            <option key={x} value={i}>
              {x}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}
