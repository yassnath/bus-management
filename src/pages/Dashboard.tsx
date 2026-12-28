import { useState } from 'react';
import { scopes } from '../lib/constants';
import { capacity, manifest, route, seatStatus, station } from '../lib/domain';
import type { Desk, Ticket } from '../types';
import {
  eyebrow,
  Heading,
  panel,
  primary,
  secondary,
} from '../components/ui/primitives';
import { BusArt } from '../components/visual/BusArt';
import { Cabin } from '../components/visual/Cabin';
import { Icon } from '../components/visual/Icon';

export function Dashboard(d: Desk) {
  const { trip, stop, setStop, state, go, date, role } = d;
  const [list, setList] = useState(false);

  const riders = manifest(state, trip.id, date);
  const routeStops = route(trip);
  const at = riders.filter((x) => x.from === stop);
  const drop = riders.filter((x) => x.to === stop);
  const boarded = at.filter((x) => x.status === 'Sudah Naik' || x.status === 'Turun').length;
  const leg =
    stop === 3
      ? 0
      : riders.filter((x) => x.from <= stop && x.to > stop && x.status !== 'Tidak Hadir')
          .length;
  const viewNames = role !== 'Driver';

  const isTripBoarding = (id: string) => {
    const tripRiders = manifest(state, id, date);
    return tripRiders.some((x) => x.status === 'Sudah Naik');
  };

  const selectedBoarding = isTripBoarding(trip.id);

  return (
    <>
      <Heading title="Keberangkatan Hari Ini">
        {scopes[role].includes('/penumpang') && (
          <button className={secondary} onClick={() => go('/penumpang')}>
            <Icon name="users" size={18} /> Data Penumpang
          </button>
        )}
        {scopes[role].includes('/pengeluaran') && (
          <button className={primary} onClick={() => go('/pengeluaran')}>
            <Icon name="upload" size={18} /> Upload Pengeluaran
          </button>
        )}
      </Heading>

      <section className="relative isolate overflow-hidden rounded-2xl bg-[#073b40] text-[#fffcf1]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[repeating-linear-gradient(120deg,transparent_0px,transparent_54px,#ffffff0d_55px,transparent_56px)] [mask-image:linear-gradient(to_right,transparent,black)]"
        />
        <div className="grid items-center gap-2 px-5 pt-5 pb-3 sm:px-7 sm:pt-6 xl:grid-cols-[.95fr_1.05fr]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className={`${eyebrow} text-[#9ee4d2]`}>
                Keberangkatan Terpilih
              </span>
              <span className="rounded border border-[#65918b] px-2 py-1 text-xs font-bold tracking-wider">
                {trip.bus}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2 sm:gap-3">
              <strong className="font-display text-[clamp(3.5rem,8vw,7rem)] leading-[.87] tabular-nums tracking-[-.025em]">
                {trip.time}
              </strong>
              <span className="font-display text-2xl font-bold text-[#9ee4d2] sm:text-3xl">WIB</span>
            </div>
            <h2 className="mt-3 text-[clamp(1rem,1.6vw,1.3rem)] font-extrabold tracking-[-.025em]">
              {routeStops.join(' – ')}
            </h2>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-extrabold text-ink ${
                  selectedBoarding ? 'bg-amber' : 'bg-[#c5e9dd]'
                }`}
              >
                <span className="size-1.5 rounded-full bg-ink" />
                {selectedBoarding ? 'Sedang boarding' : 'Terjadwal'}
              </span>
              {scopes[role].includes('/manifest') && (
                <button
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#739b96] px-3 font-bold hover:bg-[#16565a]"
                  onClick={() => go('/manifest')}
                >
                  Buka Manifest <Icon name="arrow" size={16} />
                </button>
              )}
            </div>
          </div>
          <div className="relative w-full max-w-[570px] self-end justify-self-end">
            <div className="absolute top-0 right-0 hidden text-xs font-bold tracking-[.18em] text-[#bce3d8] sm:block">
              ARMADA KOPERASI / {trip.id.slice(3)}
            </div>
            <BusArt brand={state.brand} />
          </div>
        </div>

        <div className="mx-5 border-t border-[#527a7b] pt-2 pb-3 sm:mx-7">
          <div className="relative grid sm:grid-cols-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-5 bottom-5 left-[15px] w-[5px] bg-[linear-gradient(90deg,#ffbe45_0_50%,#55bd9f_50%)] sm:top-[15px] sm:right-[12.5%] sm:bottom-auto sm:left-[12.5%] sm:h-[5px] sm:w-auto sm:bg-[linear-gradient(180deg,#ffbe45_0_50%,#55bd9f_50%)]"
            />
            {routeStops.map((name, i) => (
              <button
                key={name}
                onClick={() => setStop(i)}
                aria-pressed={stop === i}
                className="relative flex min-h-11 items-center gap-x-3 rounded px-2 text-left sm:flex-col sm:gap-0 sm:pt-2 sm:text-center"
              >
                <i
                  className={`size-[18px] shrink-0 rounded-full border-[3px] ${
                    stop === i
                      ? 'border-amber bg-amber ring-[3px] ring-ink'
                      : 'border-[#94d6c3] bg-ink'
                  }`}
                />
                <span
                  className={`font-extrabold sm:mt-1 ${
                    stop === i ? 'text-amber' : 'text-[#fffdf7]'
                  }`}
                >
                  {name}
                </span>
                <span className="text-xs text-[#d2e7df]">{station(trip, i)}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div
        className={`mt-6 grid items-start gap-5 ${viewNames ? 'md:grid-cols-[1.4fr_1fr]' : ''}`}
      >
        <div className="grid min-w-0 gap-5">
          <section className={panel}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className={`${eyebrow} text-action`}>01 / Jadwal</div>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight">
                  Jadwal Keberangkatan
                </h2>
              </div>
              <span className="rounded-md border border-rule px-2.5 py-1.5 text-xs font-extrabold text-muted">
                {d.trips.length} perjalanan
              </span>
            </div>
            <div className="hidden grid-cols-[.72fr_1.45fr_.75fr_.9fr] gap-2 border-b border-rule px-2 py-2 text-xs font-extrabold tracking-wide text-muted sm:grid">
              <span>JAM</span>
              <span>RUTE</span>
              <span>BUS</span>
              <span>STATUS</span>
            </div>
            {d.trips.map((t) => {
              const boarding = isTripBoarding(t.id);
              return (
                <button
                  key={t.id}
                  onClick={() => d.selected(t.id)}
                  aria-pressed={trip.id === t.id}
                  className={`grid min-h-[62px] w-full grid-cols-[.7fr_1.5fr_auto] items-center gap-1.5 border-b border-rule px-2 text-left last:border-b-0 sm:grid-cols-[.72fr_1.45fr_.75fr_.9fr] sm:gap-2 ${
                    trip.id === t.id
                      ? 'rounded-l border-l-[3px] border-l-action bg-[#e5f1e9]'
                      : 'border-l-[3px] border-l-transparent hover:bg-paper'
                  }`}
                >
                  <span className="font-display text-2xl font-bold tabular-nums">
                    {t.time}
                  </span>
                  <span className="font-bold leading-tight">
                    {route(t)[0]} <span className="text-action">→</span> {route(t)[3]}
                    <small className="mt-1 block text-xs text-muted sm:hidden">
                      {t.bus}
                    </small>
                  </span>
                  <span className="hidden text-xs font-extrabold sm:block">{t.bus}</span>
                  <span
                    className={`justify-self-start rounded-full px-2 py-1 text-xs leading-tight font-extrabold ${
                      boarding ? 'bg-[#ffe4a5]' : 'bg-[#e9ebe2]'
                    }`}
                  >
                    {boarding ? 'Boarding' : 'Terjadwal'}
                  </span>
                </button>
              );
            })}
          </section>

          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className={`${eyebrow} text-action`}>03 / Aktivitas Halte</div>
                <h2 className="mt-1 text-xl font-extrabold">{routeStops[stop]}</h2>
              </div>
              <span className="flex items-center gap-1 font-bold text-muted">
                <Icon name="pin" size={16} />
                {station(trip, stop)}
              </span>
            </div>
            <div className="my-4 grid grid-cols-3 divide-x divide-rule border-y border-rule py-3">
              {[
                ['Perkiraan', at.length],
                ['Sudah naik', boarded],
                ['Belum naik', at.length - boarded],
              ].map(([label, n]) => (
                <div className="px-2 text-center" key={label}>
                  <b className="block font-display text-3xl">{n}</b>
                  <span className="text-xs font-bold text-muted">{label}</span>
                </div>
              ))}
            </div>
            <p className="font-bold">
              {stop < 3
                ? `Leg berikutnya: ${routeStops[stop]} → ${routeStops[stop + 1]} · ${leg}/${capacity(trip)}`
                : 'Titik akhir perjalanan'}
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                ['Naik', at],
                ['Turun', drop],
              ].map(([label, records]) => {
                const a = records as Ticket[];
                return (
                  <div className="border-t border-rule pt-2" key={label as string}>
                    <b>
                      {label as string} · {a.length}
                    </b>
                    {viewNames &&
                      (a.length ? (
                        a.map((x) => (
                          <div
                            className="mt-1 flex justify-between gap-2 text-muted"
                            key={x.code}
                          >
                            <span>{x.name}</span>
                            <b>{x.seat}</b>
                          </div>
                        ))
                      ) : (
                        <p className="mt-1 text-muted">Tidak ada penumpang.</p>
                      ))}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {viewNames && (
          <section className={panel}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2">
              <div>
                <div className={`${eyebrow} text-action`}>02 / Okupansi</div>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight">
                  Peta Kursi
                </h2>
              </div>
              <button
                className={`${secondary} px-2.5`}
                onClick={() => setList(!list)}
                aria-pressed={list}
              >
                <Icon name={list ? 'seat' : 'list'} size={15} />
                {list ? 'Peta' : 'Daftar'}
              </button>
            </div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 border-y border-rule py-2.5">
              <span className="font-bold text-muted">
                {routeStops[Math.min(stop, 2)]} <span className="text-action">→</span>{' '}
                {routeStops[Math.min(stop + 1, 3)]}
              </span>
              <span className="font-extrabold tabular-nums">
                {stop === 3 ? 'Titik akhir' : `${leg} / ${capacity(trip)} terisi`}
              </span>
            </div>
            <Cabin
              trip={trip}
              list={list}
              status={(s) =>
                seatStatus(
                  state,
                  trip.id,
                  date,
                  s,
                  Math.min(stop, 2),
                  Math.min(stop + 1, 3),
                )
              }
              onSeat={(s) => {
                const t = riders.find(
                  (x) =>
                    x.seat === s &&
                    x.from <= Math.min(stop, 2) &&
                    x.to > Math.min(stop, 2),
                );
                if (t && ['Admin', 'Koordinator', 'Driver'].includes(role)) d.ticket(t);
              }}
            />
          </section>
        )}
      </div>
    </>
  );
}
