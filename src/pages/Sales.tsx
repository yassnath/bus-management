import { useEffect, useRef, useState } from 'react';
import { seats, stops } from '../lib/constants';
import { day, fare, issueTickets, money, route, seatStatus } from '../lib/domain';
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
import { TicketSlip } from '../components/ui/TicketSlip';
import { Cabin } from '../components/visual/Cabin';
import { Icon } from '../components/visual/Icon';

const newId = () => crypto.randomUUID().slice(0, 8).toUpperCase();

export function Sales(d: Desk) {
  const { state, change, date, trip } = d;
  const [origin, setOrigin] = useState(route(trip)[0]);
  const [dest, setDest] = useState(route(trip)[3]);
  const [size, setSize] = useState(1);
  const [picked, setPicked] = useState<string[]>([]);
  const [list, setList] = useState(false);
  const [hold, setHold] = useState('');
  const [now, setNow] = useState(Date.now);
  const [names, setNames] = useState<string[]>([]);
  const [phone, setPhone] = useState('');
  const [assist, setAssist] = useState('');
  const [member, setMember] = useState('');
  const [method, setMethod] = useState('Tunai');
  const [message, setMessage] = useState('');
  const [receipt, setReceipt] = useState('');
  const [lookup, setLookup] = useState(false);
  const [booking, setBooking] = useState('');
  const [otp, setOtp] = useState('');
  const [found, setFound] = useState('');
  const [reason, setReason] = useState('');
  const [replace, setReplace] = useState<Ticket | null>(null);
  const [wait, setWait] = useState(false);
  const [waitName, setWaitName] = useState('');

  const paymentRef = useRef<HTMLElement>(null);
  const receiptRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (hold) paymentRef.current?.scrollIntoView({ block: 'nearest' });
  }, [hold]);

  useEffect(() => {
    if (receipt) receiptRef.current?.scrollIntoView({ block: 'nearest' });
  }, [receipt]);

  // Sync origin/dest when switching branch if current direction has no trips
  useEffect(() => {
    const branchFits = d.trips.filter(
      (x) => route(x).indexOf(origin) < route(x).indexOf(dest),
    );
    if (!branchFits.length && d.trips.length) {
      const r = route(d.trips[0]);
      setOrigin(r[0]);
      setDest(r[3]);
      setPicked([]);
      setHold('');
    }
  }, [d.branch, d.trips, origin, dest]);

  const fits = d.trips.filter(
    (x) => route(x).indexOf(origin) >= 0 && route(x).indexOf(origin) < route(x).indexOf(dest),
  );

  // Auto-select the first matching trip when origin/dest changes and current trip doesn't match
  useEffect(() => {
    if (fits.length && !fits.some((x) => x.id === trip.id)) {
      d.selected(fits[0].id);
    }
  }, [fits, trip.id, d]);

  const from = route(trip).indexOf(origin);
  const to = route(trip).indexOf(dest);
  const valid = from >= 0 && to > from;
  const active = state.holds.find((x) => x.id === hold && x.until > now);
  const expired = !!hold && !active && !receipt;
  const base = valid ? fare(trip, from, to) : 0;
  const price =
    member.trim().toUpperCase() === 'ANGGOTA-DEMO' ? Math.round(base * 0.9) : base;

  const free = (id: string) => {
    const x = d.trips.find((t) => t.id === id);
    if (!x) return 0;
    const fIdx = route(x).indexOf(origin);
    const tIdx = route(x).indexOf(dest);
    return seats.filter(
      (s) =>
        (x.layout === 4 || !s.endsWith('C')) &&
        seatStatus(state, id, date, s, fIdx, tIdx, hold, replace?.code, now) === 'available',
    ).length;
  };

  const clear = () => {
    if (hold) change((s) => ({ ...s, holds: s.holds.filter((h) => h.id !== hold) }));
    setHold('');
    setPicked([]);
    setReceipt('');
    setMessage('');
  };

  const swapStops = () => {
    clear();
    setOrigin(dest);
    setDest(origin);
  };

  const reserve = () => {
    if (!d.online) {
      setMessage('Sambungkan kembali untuk menahan kursi.');
      return;
    }
    if (!valid || date < day() || picked.length !== size) {
      setMessage(`Pilih tanggal, rute, dan ${size} kursi.`);
      return;
    }
    if (
      picked.some(
        (s) =>
          seatStatus(state, trip.id, date, s, from, to, hold, replace?.code) !==
          'available',
      )
    ) {
      setMessage('Kursi tidak lagi tersedia. Pilih ulang.');
      return;
    }
    const id = newId();
    const until = Date.now() + 300000;
    change((s) =>
      picked.some(
        (seat) =>
          seatStatus(s, trip.id, date, seat, from, to, hold, replace?.code) !==
          'available',
      )
        ? s
        : {
            ...s,
            holds: [
              ...s.holds.filter((h) => h.until > Date.now() && h.id !== hold),
              { id, trip: trip.id, date, from, to, seats: picked, until },
            ],
          },
    );
    setHold(id);
    setMessage('');
  };

  const book = () => {
    if (!d.online) {
      setMessage('Pembayaran tidak tersedia saat luring.');
      return;
    }
    if (!active || active.until <= Date.now()) {
      setMessage('Penahanan habis. Tahan ulang kursi.');
      return;
    }
    if (member && member.trim().toUpperCase() !== 'ANGGOTA-DEMO') {
      setMessage('Kode anggota tidak terverifikasi. Kosongkan untuk tarif standar.');
      return;
    }
    if (
      !replace &&
      (picked.some((_, i) => !names[i]?.trim()) ||
        !/^[+\d\s]{8,20}$/.test(phone.trim()))
    ) {
      setMessage('Isi semua nama penumpang dan nomor kontak dengan benar.');
      return;
    }
    if (
      picked.some(
        (s) =>
          seatStatus(state, trip.id, date, s, from, to, hold, replace?.code) !==
          'available',
      )
    ) {
      setMessage('Kursi berubah. Tahan ulang sebelum membayar.');
      return;
    }
    if (
      replace &&
      (!reason.trim() ||
        state.tickets.find((t) => t.code === replace.code)?.status !== 'Menunggu')
    ) {
      setMessage('Tiket tidak bisa dijadwal ulang atau alasan belum diisi.');
      return;
    }
    const id = replace?.booking ?? `BK-${newId()}`;
    const issued = picked.map(
      (seat, i): Ticket => ({
        code: `SJ-${newId()}`,
        booking: id,
        trip: trip.id,
        date,
        seat,
        from,
        to,
        name: replace?.name ?? names[i].trim(),
        phone: replace?.phone ?? phone.trim(),
        assistance: replace?.assistance ?? assist,
        amount: replace?.amount ?? price,
        method: replace?.method ?? method,
        agent: replace?.agent ?? d.agent,
        shift: replace?.shift ?? d.shift,
        status: 'Menunggu',
      }),
    );
    change(
      (s) => issueTickets(s, hold, issued, replace?.code),
      replace
        ? `Jadwal ulang ${replace.code}: ${reason.trim()}`
        : `Pembayaran ${method} · ${id}`,
    );
    setReceipt(issued[0].code);
    setHold('');
    setPicked([]);
    setReplace(null);
    setNames([]);
    setPhone('');
    setAssist('');
    setMember('');
    setReason('');
    setMessage('');
  };

  const entry = state.tickets.find((t) => t.code === receipt);

  return (
    <>
      <Heading
        title="Loket Tiket"
        description="Penjualan langsung, ubah jadwal, dan cetak ulang tiket penumpang."
      >
        <button
          className={secondary}
          onClick={() => {
            setLookup(true);
            setFound('');
            setMessage('');
          }}
        >
          Cari pesanan
        </button>
      </Heading>

      {replace && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#ffe4a5] p-3 font-bold">
          Ubah jadwal · {replace.name} · {replace.seat}
          <button
            className={secondary}
            onClick={() => {
              clear();
              setReplace(null);
              setReason('');
            }}
          >
            Batalkan perubahan
          </button>
        </div>
      )}

      {!lookup && message && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-[#d48c82] bg-[#fff0eb] p-3 font-bold text-[#80271d]"
        >
          {message}
        </p>
      )}

      {receipt &&
        (entry ? (
          <section ref={receiptRef} className={`${panel} mb-5 max-w-xl`}>
            <h2 className="mb-3 text-xl font-extrabold">Tiket siap digunakan</h2>
            <div className="grid gap-4">
              {state.tickets
                .filter((t) => !t.cancelled && t.booking === entry.booking)
                .map((t) => {
                  const ticketTrip = state.trips.find((x) => x.id === t.trip) ?? trip;
                  return (
                    <TicketSlip
                      key={t.code}
                      t={t}
                      trip={ticketTrip}
                      brand={state.brand}
                    />
                  );
                })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2" data-no-print>
              <button className={primary} onClick={() => window.print()}>
                Cetak tiket
              </button>
              <button className={secondary} onClick={clear}>
                Pesanan baru
              </button>
            </div>
          </section>
        ) : (
          <p role="alert" className="mb-4">
            Transaksi tidak tersimpan. Periksa ketersediaan dan coba lagi.
          </p>
        ))}

      <div data-no-print className="grid items-start gap-5 xl:grid-cols-[1fr_1fr]">
        <div className="grid gap-5">
          <section className={panel}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-extrabold">01 / Pilih perjalanan</h2>
              <button
                type="button"
                className={`${secondary} px-3 text-xs`}
                onClick={swapStops}
              >
                <Icon name="refresh" size={14} /> Tukar arah
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Titik naik">
                <select
                  className={input}
                  value={origin}
                  onChange={(e) => {
                    clear();
                    setOrigin(e.target.value);
                  }}
                >
                  {stops.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Titik turun">
                <select
                  className={input}
                  value={dest}
                  onChange={(e) => {
                    clear();
                    setDest(e.target.value);
                  }}
                >
                  {stops.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Tanggal">
                <input
                  type="date"
                  className={input}
                  min={day()}
                  value={date}
                  onChange={(e) => {
                    if (e.target.value) {
                      clear();
                      d.setDate(e.target.value);
                    }
                  }}
                />
              </Field>
              <Field label="Jumlah penumpang">
                <select
                  className={input}
                  value={size}
                  disabled={!!replace}
                  onChange={(e) => {
                    clear();
                    setSize(+e.target.value);
                  }}
                >
                  {[1, 2, 3, 4, 5, 6].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="mt-4 divide-y divide-rule border-y border-rule">
              {fits.length ? (
                fits.map((x) => (
                  <button
                    key={x.id}
                    aria-pressed={x.id === trip.id}
                    onClick={() => {
                      clear();
                      d.selected(x.id);
                    }}
                    className={`flex min-h-14 w-full flex-wrap items-center justify-between gap-1 px-2 text-left ${
                      x.id === trip.id ? 'bg-[#e4efe7]' : ''
                    }`}
                  >
                    <span className="font-display text-2xl font-bold">
                      {x.time} WIB
                    </span>
                    <span>
                      {money(
                        fare(
                          x,
                          route(x).indexOf(origin),
                          route(x).indexOf(dest),
                        ),
                      )}
                    </span>
                    <strong>{free(x.id)} tersisa</strong>
                    <Icon name="chevron" size={16} />
                  </button>
                ))
              ) : (
                <p className="py-3 text-muted">
                  Tidak ada perjalanan untuk kombinasi titik ini.
                </p>
              )}
            </div>

            {fits.length > 0 && fits.every((x) => free(x.id) < size) && (
              <button
                className={`${secondary} mt-3`}
                onClick={() => {
                  if (!fits.some((x) => x.id === trip.id)) d.selected(fits[0].id);
                  setWait(true);
                }}
              >
                Daftar tunggu
              </button>
            )}
          </section>

          {hold && (
            <section ref={paymentRef} className={panel}>
              <h2 className="mb-2 text-xl font-extrabold">
                03 / {replace ? 'Terbitkan tiket pengganti' : 'Data dan pembayaran'}
              </h2>
              {expired ? (
                <p role="alert">
                  Waktu penahanan habis. Pilih atau tahan ulang kursi.
                </p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    book();
                  }}
                  className="grid gap-3"
                >
                  <p className="font-bold">
                    Penahanan tersisa{' '}
                    {Math.max(0, Math.ceil(((active?.until ?? now) - now) / 1000))}{' '}
                    detik.
                  </p>
                  {!replace ? (
                    <>
                      {picked.map((s, i) => (
                        <Field label={`Nama penumpang · ${s}`} key={s}>
                          <input
                            required
                            className={input}
                            value={names[i] ?? ''}
                            onChange={(e) =>
                              setNames((a) =>
                                Object.assign([...a], { [i]: e.target.value }),
                              )
                            }
                          />
                        </Field>
                      ))}
                      <Field label="Nomor kontak pesanan">
                        <input
                          type="tel"
                          autoComplete="tel"
                          required
                          className={input}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </Field>
                      <Field label="Bantuan (opsional)">
                        <input
                          className={input}
                          value={assist}
                          onChange={(e) => setAssist(e.target.value)}
                        />
                      </Field>
                      <Field label="Kode anggota (opsional: ANGGOTA-DEMO)">
                        <input
                          className={input}
                          value={member}
                          onChange={(e) => setMember(e.target.value)}
                        />
                      </Field>
                      <Field label="Metode pembayaran · simulasi">
                        <select
                          className={input}
                          value={method}
                          onChange={(e) => setMethod(e.target.value)}
                        >
                          {['Tunai', 'QRIS', 'Transfer'].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </Field>
                      <p>
                        {size} × {money(price)} ·{' '}
                        {price === base
                          ? 'Tarif standar'
                          : 'Tarif anggota terverifikasi, diskon 10%'}
                      </p>
                    </>
                  ) : (
                    <>
                      <p>
                        Pembayaran lama dialihkan ke tiket pengganti. Tidak ada
                        penyesuaian tarif dalam simulasi.
                      </p>
                      <Field label="Alasan perubahan">
                        <input
                          required
                          className={input}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                        />
                      </Field>
                    </>
                  )}
                  <button className={primary}>
                    {replace
                      ? 'Konfirmasi jadwal ulang'
                      : `Konfirmasi ${method} · ${money(price * size)}`}
                  </button>
                </form>
              )}
            </section>
          )}
        </div>

        <section className={panel}>
          <div className="mb-3 flex flex-wrap justify-between gap-2">
            <h2 className="text-xl font-extrabold">02 / Pilih kursi</h2>
            <button
              className={secondary}
              onClick={() => setList(!list)}
              aria-pressed={list}
            >
              {list ? 'Peta' : 'Daftar'}
            </button>
          </div>
          {valid ? (
            <>
              <Cabin
                trip={trip}
                list={list}
                status={(s) =>
                  picked.includes(s)
                    ? 'selected'
                    : seatStatus(
                        state,
                        trip.id,
                        date,
                        s,
                        from,
                        to,
                        hold,
                        replace?.code,
                        now,
                      )
                }
                onSeat={(s) => {
                  if (hold && !expired) {
                    setMessage('Lepaskan penahanan untuk mengubah pilihan.');
                    return;
                  }
                  if (picked.includes(s)) {
                    setPicked(picked.filter((x) => x !== s));
                    setMessage('');
                    return;
                  }
                  if (
                    seatStatus(
                      state,
                      trip.id,
                      date,
                      s,
                      from,
                      to,
                      hold,
                      replace?.code,
                    ) !== 'available'
                  ) {
                    setMessage('Kursi tidak tersedia pada segmen ini.');
                    return;
                  }
                  if (picked.length === size) {
                    setMessage('Jumlah kursi sudah sesuai jumlah penumpang.');
                    return;
                  }
                  setPicked([...picked, s]);
                  setMessage('');
                }}
              />
              <div className="sticky bottom-0 z-10 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-rule bg-white pt-3 pb-[env(safe-area-inset-bottom)]">
                <b>
                  {picked.length}/{size} kursi · {money(replace?.amount ?? price * size)}
                </b>
                {active ? (
                  <button className={secondary} onClick={clear}>
                    Lepaskan kursi
                  </button>
                ) : (
                  <button className={primary} onClick={reserve}>
                    Tahan kursi
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-muted">
              Pilih perjalanan yang valid untuk melihat kursi.
            </p>
          )}
        </section>
      </div>

      {lookup && (
        <Modal
          title="Cari pesanan"
          onClose={() => {
            setLookup(false);
            setMessage('');
          }}
        >
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const code = booking.trim().toUpperCase();
              const match = state.tickets.some(
                (t) =>
                  t.booking === code && d.trips.some((x) => x.id === t.trip),
              );
              setFound(otp === '123456' && match ? code : '');
              setMessage(
                otp === '123456' && match
                  ? ''
                  : 'Kode pesanan atau OTP tidak cocok.',
              );
            }}
          >
            <Field label="Kode pesanan">
              <input
                className={input}
                placeholder="Contoh: BK-0101"
                required
                value={booking}
                onChange={(e) => setBooking(e.target.value)}
              />
            </Field>
            <Field label="OTP simulasi · 123456">
              <input
                className={input}
                required
                inputMode="numeric"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </Field>
            <button className={primary}>Verifikasi pesanan</button>
          </form>
          {message && (
            <p role="status" className="mt-3 font-bold">
              {message}
            </p>
          )}
          {found && (
            <div className="mt-4 grid gap-3">
              <Field label="Alasan pembatalan (wajib untuk pembatalan)">
                <input
                  className={input}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
              {state.tickets
                .filter(
                  (t) =>
                    t.booking === found && d.trips.some((x) => x.id === t.trip),
                )
                .map((t) => {
                  const ticketTrip =
                    state.trips.find((x) => x.id === t.trip) ?? trip;
                  return (
                    <article key={t.code} className={panel}>
                      <TicketSlip
                        t={t}
                        trip={ticketTrip}
                        brand={state.brand}
                      />
                      <div data-no-print className="mt-3 flex flex-wrap gap-2">
                        <button
                          className={secondary}
                          onClick={() => window.print()}
                        >
                          Cetak
                        </button>
                        {!t.cancelled && t.status === 'Menunggu' && (
                          <>
                            <button
                              className={secondary}
                              onClick={() => {
                                clear();
                                setReplace(t);
                                setSize(1);
                                setReason('');
                                setLookup(false);
                              }}
                            >
                              Ubah jadwal
                            </button>
                            <button
                              className={secondary}
                              onClick={() => {
                                if (!reason.trim()) {
                                  setMessage('Isi alasan pembatalan.');
                                  return;
                                }
                                change(
                                  (s) => ({
                                    ...s,
                                    tickets: s.tickets.map((x) =>
                                      x.code === t.code
                                        ? {
                                            ...x,
                                            cancelled: true,
                                            refundRequested: true,
                                          }
                                        : x,
                                    ),
                                  }),
                                  `Pembatalan ${t.code}: ${reason.trim()}`,
                                );
                                setMessage(
                                  'Kursi dilepas, QR dinonaktifkan, dan refund diajukan.',
                                );
                              }}
                            >
                              Batalkan & ajukan refund
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
            </div>
          )}
        </Modal>
      )}

      {wait && (
        <Modal title="Daftar tunggu" onClose={() => setWait(false)}>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              change((s) => ({
                ...s,
                waitlist: [
                  ...s.waitlist,
                  { name: waitName, phone, trip: trip.id, date },
                ],
              }));
              setWait(false);
              setWaitName('');
              setMessage('Permintaan daftar tunggu tersimpan pada demo ini.');
            }}
          >
            <Field label="Nama">
              <input
                required
                className={input}
                value={waitName}
                onChange={(e) => setWaitName(e.target.value)}
              />
            </Field>
            <Field label="Kontak">
              <input
                required
                type="tel"
                className={input}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>
            <button className={primary}>Daftar</button>
          </form>
        </Modal>
      )}
    </>
  );
}
