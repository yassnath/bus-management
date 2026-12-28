import { useState } from 'react';
import { money } from '../lib/domain';
import type { Desk } from '../types';
import {
  Field,
  Heading,
  input,
  panel,
  primary,
} from '../components/ui/primitives';

export function Refunds(d: Desk) {
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');

  const records = d.state.tickets.filter(
    (t) => t.refundRequested && d.trips.some((x) => x.id === t.trip),
  );

  return (
    <>
      <Heading
        title="Pengembalian Dana"
        description="Tinjau pengajuan cabang dan setujui pengembalian dana simulasi."
      />
      <section className={panel}>
        <Field label="Alasan keputusan">
          <input
            className={input}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
        {msg && (
          <p role="status" className="mt-2 font-bold">
            {msg}
          </p>
        )}
        {records.length ? (
          records.map((t) => (
            <div
              className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3"
              key={t.code}
            >
              <div>
                <p>
                  <b>{t.code}</b> · {t.name} ({t.seat})
                </p>
                <p className="text-muted">
                  {t.method} · {money(t.amount)} · {t.date}
                </p>
              </div>
              <button
                className={primary}
                onClick={() => {
                  if (!reason.trim()) {
                    setMsg('Isi alasan persetujuan terlebih dahulu.');
                    return;
                  }
                  d.change(
                    (s) => ({
                      ...s,
                      tickets: s.tickets.map((x) =>
                        x.code === t.code
                          ? {
                              ...x,
                              refundAmount: x.amount,
                              refundRequested: false,
                            }
                          : x,
                      ),
                    }),
                    `Setujui refund ${t.code}: ${reason.trim()}`,
                  );
                  setMsg(`Refund ${t.code} disetujui.`);
                  setReason('');
                }}
              >
                Setujui refund
              </button>
            </div>
          ))
        ) : (
          <p className="mt-3 text-muted">Tidak ada pengajuan menunggu.</p>
        )}
      </section>
    </>
  );
}
