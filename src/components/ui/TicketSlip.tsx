import { useEffect, useState } from 'react';
import { dateLabel, money, route } from '../../lib/domain';
import type { Ticket, Trip } from '../../types';

export function TicketSlip({
  t,
  trip,
  brand,
}: {
  t: Ticket;
  trip: Trip;
  brand: string;
}) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    let current = true;
    if (!t.cancelled) {
      void import('qrcode')
        .then((q) =>
          q.default.toDataURL(t.code, {
            margin: 1,
            width: 160,
            errorCorrectionLevel: 'M',
          }),
        )
        .then((value) => {
          if (current) setUrl(value);
        })
        .catch(() => {
          if (current) setUrl('');
        });
    }
    return () => {
      current = false;
    };
  }, [t.code, t.cancelled]);

  return (
    <article className="relative border-y-2 border-dashed border-action bg-[#fffdf7] p-4 [mask-image:radial-gradient(circle_at_left,#0000_5px,#000_6px),radial-gradient(circle_at_right,#0000_5px,#000_6px)] [mask-size:51%_15px] [mask-position:left,right] [mask-repeat:repeat-y]">
      <div className="flex flex-wrap justify-between gap-3">
        <span className="font-display text-3xl font-bold italic">{brand}</span>
        <b>{t.cancelled ? 'Dibatalkan' : 'LUNAS'}</b>
      </div>
      <p className="my-2 font-bold">
        {route(trip)[t.from]} → {route(trip)[t.to]}
      </p>
      <p>
        {dateLabel(t.date)} · {trip.time} WIB
      </p>
      <div className="my-3 flex justify-between gap-2 border-y border-dashed border-rule py-3">
        <div>
          <strong>{t.name}</strong>
          <p>
            {t.method} · {money(t.amount)}
          </p>
        </div>
        <b className="font-display text-4xl">{t.seat}</b>
      </div>
      {!t.cancelled &&
        (url ? (
          <img
            className="mx-auto size-32"
            src={url}
            alt={`QR tiket ${t.code}`}
            onError={() => setUrl('')}
          />
        ) : (
          <p className="text-center">Gunakan kode tiket di bawah.</p>
        ))}
      <p className="break-all text-center font-bold">{t.code}</p>
      <p className="mt-1 text-center text-muted">
        Pesanan {t.booking} · {t.status}
      </p>
    </article>
  );
}
