import type { PendingScan, State, Ticket, Trip } from '../types/index.ts';
import { initialTrips, seats, stops, terminals } from './constants.ts';

export const day = (d = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);

export const formatDate = (d: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : d;
};

export const formatDateTime = (ms: number) => {
  const dt = new Date(ms);
  const datePart = formatDate(day(dt));
  const timePart = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dt);
  return `${datePart} ${timePart}`;
};

export const dateLabel = (d: string) => formatDate(d);

export const money = (n: number) => `Rp${n.toLocaleString('id-ID')}`;

const seedNames = [
  'Nadia Pratama',
  'Bima Santoso',
  'Rani Wulandari',
  'Fajar Nugraha',
  'Ayu Maharani',
  'Rizky Putra',
  'Dewi Lestari',
  'Yoga Saputra',
  'Sinta Ramadhani',
  'Ardi Hidayat',
  'Nisa Anjani',
  'Taufik Akbar',
  'Dina Rahma',
  'Rio Prakoso',
  'Rara Sari',
  'Andi Firmansyah',
  'Nina Kartika',
  'Bayu Putra',
  'Lina Pertiwi',
  'Intan Sari',
  'Rafi Utama',
  'Putri Anggraini',
  'Rendi Kurnia',
  'Ari Cahyadi',
];

export function seed(): State {
  const blockedSeed = new Set(['1D', '3B', '4C', '5D', '6D', '7A', '8A', '8B']);
  const tickets = initialTrips.flatMap((t, k) =>
    seats
      .filter((s) => !blockedSeed.has(s) && (t.layout === 4 || !s.endsWith('C')))
      .slice(0, [24, 15, 8, 0][k])
      .map(
        (seat, i): Ticket => ({
          code: `${t.id}-${i + 101}`,
          booking: `BK-${k}${i + 101}`,
          trip: t.id,
          date: day(),
          seat,
          from: 0,
          to: i % 6 === 0 ? 1 : i % 4 === 0 ? 2 : 3,
          name: seedNames[i],
          phone: `08130000${1200 + i}`,
          assistance: '',
          amount: t.fare,
          method: i % 3 === 0 ? 'Transfer' : 'QRIS',
          agent: 'Sistem',
          shift: 'awal',
          status: k === 0 && i < 18 ? 'Sudah Naik' : 'Menunggu',
        }),
      ),
  );

  return {
    trips: initialTrips,
    tickets,
    holds: [],
    closed: [],
    audit: [],
    shifts: [],
    waitlist: [],
    paymentDocs: [],
    finance: [
      {
        id: 'FIN-101',
        date: day(),
        type: 'Pemasukan',
        category: 'Setoran Angkutan',
        description: 'Pendapatan angkutan penumpang armada SL-071 (Malang – Surabaya)',
        amount: 1560000,
        branch: 'Malang',
        tripId: 'SL-071',
        submittedBy: 'Nara',
        status: 'Disetujui',
        createdAt: Date.now() - 8400000,
      },
      {
        id: 'FIN-102',
        date: day(),
        type: 'Pemasukan',
        category: 'Sewa & Carter',
        description: 'Tambahan carter rombongan Malang – Surabaya',
        amount: 650000,
        branch: 'Malang',
        tripId: 'SL-092',
        submittedBy: 'Nara',
        status: 'Disetujui',
        createdAt: Date.now() - 7200000,
      },
      {
        id: 'FIN-103',
        date: day(),
        type: 'Pengeluaran',
        category: 'BBM / Solar',
        description: 'Isi solar penuh armada SL-071 di SPBU Arjosari',
        amount: 420000,
        branch: 'Malang',
        tripId: 'SL-071',
        submittedBy: 'Wahyu',
        status: 'Disetujui',
        createdAt: Date.now() - 5400000,
      },
      {
        id: 'FIN-104',
        date: day(),
        type: 'Pengeluaran',
        category: 'Tol & Parkir',
        description: 'Biaya tol Pandaan – Waru & parkir terminal',
        amount: 115000,
        branch: 'Malang',
        tripId: 'SL-092',
        submittedBy: 'Dimas',
        status: 'Menunggu',
        createdAt: Date.now() - 1800000,
      },
    ],
    brand: 'ANJEM',
    pending: [],
    conflicts: [],
    staff: [
      { name: 'Nara', role: 'Admin', branch: 'Malang' },
      { name: 'Dimas', role: 'Koordinator', branch: 'Malang' },
      { name: 'Wahyu', role: 'Driver', branch: 'Malang' },
      { name: 'Sinta', role: 'Bendahara', branch: 'Malang' },
      { name: 'Budi', role: 'User', branch: 'Malang' },
    ],
  };
}

export const overlap = (a: number, b: number, c: number, d: number) => a < d && c < b;

export const route = (trip: Trip) => (trip.reverse ? [...stops].reverse() : stops);

export const station = (trip: Trip, index: number) =>
  terminals[trip.reverse ? 3 - index : index];

export const manifest = (state: State, trip: string, date: string) =>
  state.tickets.filter((t) => !t.cancelled && t.trip === trip && t.date === date);

export const capacity = (t: Trip) => t.layout * 8;

export const fare = (trip: Trip, from: number, to: number) =>
  Math.round((trip.fare * (to - from)) / 3 / 1000) * 1000;

export const stopKey = (trip: string, date: string, stop: number) => `${date}/${trip}/${stop}`;

export const activeShift = (s: State, agent: string) =>
  `${day()}/${agent}/${s.shifts.filter((x) => x.agent === agent && x.date === day()).length + 1}`;

export const isBlocked = (seat: string) => seat === '8B';

export function seatStatus(
  s: State,
  trip: string,
  date: string,
  seat: string,
  from: number,
  to: number,
  ignoreHold = '',
  ignoreCode = '',
  now = Date.now(),
) {
  if (isBlocked(seat)) return 'blocked';
  if (
    manifest(s, trip, date).some(
      (t) => t.seat === seat && t.code !== ignoreCode && overlap(from, to, t.from, t.to),
    )
  ) {
    return 'sold';
  }
  if (
    s.holds.some(
      (h) =>
        h.id !== ignoreHold &&
        h.trip === trip &&
        h.date === date &&
        h.until > now &&
        h.seats.includes(seat) &&
        overlap(from, to, h.from, h.to),
    )
  ) {
    return 'held';
  }
  return 'available';
}

export function scanError(
  s: State,
  code: string,
  trip: string,
  date: string,
  stop: number,
) {
  const t = s.tickets.find((x) => x.code === code);
  if (!t || t.cancelled) {
    return t ? 'Tiket telah dibatalkan.' : 'Kode tiket tidak ditemukan.';
  }
  if (t.trip !== trip || t.date !== date) return 'Tiket bukan untuk keberangkatan ini.';
  if (t.from !== stop) return 'Tiket bukan untuk titik naik ini.';
  if (t.status !== 'Menunggu' || s.pending.some((x) => x.code === code)) {
    return 'Tiket sudah dipindai atau tidak berlaku untuk naik.';
  }
  if (s.closed.includes(stopKey(trip, date, stop))) return 'Titik naik sudah ditutup.';
  return '';
}

export const settlement = (s: State, shift: string) => {
  const sales = s.tickets.filter((t) => t.shift === shift && t.amount > 0);
  const cash = sales
    .filter((t) => t.method === 'Tunai')
    .reduce((n, t) => n + t.amount - (t.refundAmount ?? 0), 0);
  const digital = sales
    .filter((t) => t.method !== 'Tunai')
    .reduce((n, t) => n + t.amount - (t.refundAmount ?? 0), 0);
  return {
    cash,
    digital,
    commission: Math.round((cash + digital) * 0.05),
    sales: sales.length,
  };
};

export function issueTickets(
  s: State,
  holdId: string,
  issued: Ticket[],
  replaced?: string,
  now = Date.now(),
): State {
  const hold = s.holds.find((h) => h.id === holdId && h.until > now);
  if (
    !hold ||
    hold.seats.length !== issued.length ||
    new Set(issued.map((t) => t.seat)).size !== issued.length
  ) {
    return s;
  }
  if (
    replaced &&
    !s.tickets.some((t) => t.code === replaced && !t.cancelled && t.status === 'Menunggu')
  ) {
    return s;
  }
  if (
    issued.some(
      (t) =>
        t.trip !== hold.trip ||
        t.date !== hold.date ||
        t.from !== hold.from ||
        t.to !== hold.to ||
        !hold.seats.includes(t.seat) ||
        seatStatus(s, t.trip, t.date, t.seat, t.from, t.to, holdId, replaced, now) !== 'available',
    )
  ) {
    return s;
  }

  return {
    ...s,
    holds: s.holds.filter((h) => h.id !== holdId),
    tickets: [
      ...s.tickets.map((t) => (t.code === replaced ? { ...t, cancelled: true, amount: 0 } : t)),
      ...issued,
    ],
  };
}

export function applyScan(s: State, p: PendingScan, queued = false): State {
  if (scanError(s, p.code, p.trip, p.date, p.stop)) return s;
  return queued
    ? { ...s, pending: [...s.pending, p] }
    : {
      ...s,
      tickets: s.tickets.map((t) => (t.code === p.code ? { ...t, status: 'Sudah Naik' } : t)),
    };
}

export function syncScans(s: State): State {
  if (!s.pending.length) return s;
  let next: State = { ...s, pending: [] };
  for (const p of s.pending) {
    const error = scanError(next, p.code, p.trip, p.date, p.stop);
    next = error
      ? { ...next, conflicts: [...next.conflicts, `${p.code}: ${error}`] }
      : applyScan(next, p);
  }
  return next;
}

export function closeShift(s: State, id: string, agent: string, amount: number): State {
  if (
    amount < 0 ||
    !Number.isFinite(amount) ||
    s.shifts.some((x) => x.id === id) ||
    !settlement(s, id).sales
  ) {
    return s;
  }
  return { ...s, shifts: [...s.shifts, { id, date: day(), agent, amount }] };
}
