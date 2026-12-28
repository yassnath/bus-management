import { useState } from 'react';
import { closeShift, formatDate, money, settlement } from '../lib/domain';
import type { Desk } from '../types';
import {
  Field,
  Heading,
  input,
  Modal,
  panel,
  primary,
  secondary,
} from '../components/ui/primitives';
import { RecordFilters } from '../components/ui/RecordFilters';
import { useRecordFilters } from '../components/ui/useRecordFilters';

export function Settlement(d: Desk) {
  const f = useRecordFilters(d);
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [slip, setSlip] = useState('');

  const sales = d.state.tickets.filter(
    (t) =>
      f.filtered.some((x) => x.id === t.trip) &&
      (!f.date || t.date === f.date) &&
      !['awal', 'Daring'].includes(t.shift) &&
      (!['Admin', 'Koordinator'].includes(d.role) || t.agent === d.agent) &&
      t.amount > 0,
  );

  const summarized = { ...d.state, tickets: sales };
  const ids = [...new Set(sales.map((t) => t.shift))];
  const current = settlement(
    { ...d.state, tickets: d.state.tickets.filter((t) => t.amount > 0) },
    d.shift,
  );
  const shown = d.state.shifts.find((x) => x.id === slip);
  const totals = settlement(d.state, slip);

  return (
    <>
      <Heading
        title="Setoran & Rekonsiliasi"
        description="Bandingkan kas bersih, setoran aktual, pembayaran digital, dan komisi."
      />
      <RecordFilters {...f.props} />
      {['Admin', 'Koordinator', 'Bendahara'].includes(d.role) && (
        <form
          data-no-print
          className={`${panel} mb-4 grid gap-3`}
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(amount);
            if (!amount || n < 0 || !current.sales) {
              setMessage(
                'Masukkan setoran aktual untuk sif yang memiliki penjualan.',
              );
              return;
            }
            d.change(
              (s) => closeShift(s, d.shift, d.agent, n),
              `Tutup sif · ${d.shift}`,
            );
            setMessage(`Sif ditutup. Selisih ${money(n - current.cash)}.`);
            setSlip(d.shift);
            setAmount('');
          }}
        >
          <h2 className="text-xl font-extrabold">
            Tutup sif saya · {d.agent}
          </h2>
          <p>
            Kas bersih {money(current.cash)} · {current.sales} penumpang
          </p>
          <Field label="Setoran aktual (Rp)">
            <input
              className={input}
              type="number"
              min="0"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </Field>
          <button className={`${primary} justify-self-start`}>Tutup sif</button>
          {message && <p role="status">{message}</p>}
        </form>
      )}
      <section className={panel}>
        <h2 className="mb-3 text-xl font-extrabold">Ringkasan per sif</h2>
        {ids.length ? (
          ids.map((id) => {
            const a = settlement(summarized, id);
            const closed = d.state.shifts.find((x) => x.id === id);
            const first = sales.find((t) => t.shift === id);
            return (
              <article key={id} className="border-t border-rule py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b>
                    {first?.agent} · {id}
                  </b>
                  {closed && (
                    <button
                      className={secondary}
                      onClick={() => setSlip(id)}
                    >
                      Buka slip
                    </button>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 tabular-nums sm:grid-cols-3 xl:grid-cols-5">
                  {[
                    ['Kas bersih', money(a.cash)],
                    [
                      'Setoran aktual',
                      closed ? money(closed.amount) : 'Sif terbuka',
                    ],
                    [
                      'Selisih',
                      closed ? money(closed.amount - a.cash) : '—',
                    ],
                    ['Digital', money(a.digital)],
                    ['Komisi (5%)', money(a.commission)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-muted">{label}</p>
                      <b>{value}</b>
                    </div>
                  ))}
                </div>
              </article>
            );
          })
        ) : (
          <p className="text-muted">
            Belum ada setoran penumpang untuk filter ini.
          </p>
        )}
      </section>
      {shown && (
        <Modal title="Slip setoran" onClose={() => setSlip('')}>
          <div className="border-y border-dashed border-action py-3">
            <h2 className="text-xl font-extrabold">
              {d.state.brand} · Slip setoran
            </h2>
            <p>
              {formatDate(shown.date)} · {shown.agent}
            </p>
            <p>Kas diharapkan: {money(totals.cash)}</p>
            <p>Setoran aktual: {money(shown.amount)}</p>
            <p>Selisih: {money(shown.amount - totals.cash)}</p>
            <p>
              Digital: {money(totals.digital)} · Komisi:{' '}
              {money(totals.commission)}
            </p>
            <p>{totals.sales} penumpang tercatat</p>
          </div>
          <button
            data-no-print
            className={`${primary} mt-3`}
            onClick={() => window.print()}
          >
            Cetak slip
          </button>
        </Modal>
      )}
    </>
  );
}
