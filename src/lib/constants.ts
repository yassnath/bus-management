import type { Role, Trip } from '../types';

export const stops = ['Malang', 'Lawang', 'Pandaan', 'Surabaya'];
export const terminals = [
  'Terminal Arjosari',
  'Pasar Lawang',
  'Terminal Pandaan',
  'Terminal Purabaya',
];

export const seats = Array.from({ length: 8 }, (_, i) =>
  ['A', 'B', 'C', 'D'].map((l) => `${i + 1}${l}`),
).flat();

export const initialTrips: Trip[] = [
  {
    id: 'SL-071',
    time: '07.30',
    bus: 'SL–071',
    crew: 'Dimas',
    driver: 'Wahyu',
    member: 'Sari Transport',
    branch: 'Malang',
    layout: 4,
    fare: 65000,
  },
  {
    id: 'SL-092',
    time: '09.15',
    bus: 'SL–092',
    crew: 'Hana',
    driver: 'Bagus',
    member: 'Sari Transport',
    branch: 'Malang',
    layout: 4,
    fare: 65000,
  },
  {
    id: 'SL-114',
    time: '11.45',
    bus: 'SL–114',
    crew: 'Yoga',
    driver: 'Arif',
    member: 'Mitra Jaya',
    branch: 'Malang',
    layout: 3,
    fare: 70000,
  },
  {
    id: 'SL-143',
    time: '14.00',
    bus: 'SL–143',
    crew: 'Rina',
    driver: 'Eko',
    member: 'Mitra Jaya',
    branch: 'Surabaya',
    layout: 4,
    fare: 65000,
    reverse: true,
  },
];

export const scopes: Record<Role, string[]> = {
  User: ['/', '/dokumentasi'],
  Admin: [
    '/',
    '/keberangkatan',
    '/manifest',
    '/penumpang',
    '/armada',
    '/keuangan',
    '/pengeluaran',
    '/dokumentasi',
    '/peran',
    '/setoran',
    '/laporan',
    '/pengaturan',
  ],
  Driver: ['/', '/keberangkatan', '/manifest', '/pengeluaran'],
  Bendahara: ['/', '/keuangan', '/pengeluaran', '/dokumentasi', '/setoran', '/laporan'],
  Koordinator: [
    '/',
    '/keberangkatan',
    '/manifest',
    '/penumpang',
    '/armada',
    '/pengeluaran',
    '/dokumentasi',
    '/laporan',
  ],
};
