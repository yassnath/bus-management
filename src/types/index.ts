export const roles = [
  'User',
  'Admin',
  'Driver',
  'Bendahara',
  'Koordinator',
] as const;

export type Role = (typeof roles)[number];

export type Trip = {
  id: string;
  time: string;
  bus: string;
  crew: string;
  driver: string;
  member: string;
  branch: string;
  layout: 4 | 3;
  fare: number;
  reverse?: boolean;
};

export type TicketStatus = 'Menunggu' | 'Sudah Naik' | 'Turun' | 'Tidak Hadir';

export type Ticket = {
  code: string;
  booking: string;
  trip: string;
  date: string;
  seat: string;
  from: number;
  to: number;
  name: string;
  phone: string;
  assistance: string;
  amount: number;
  method: string;
  agent: string;
  shift: string;
  status: TicketStatus;
  cancelled?: boolean;
  refundRequested?: boolean;
  refundAmount?: number;
};

export type Hold = {
  id: string;
  trip: string;
  date: string;
  from: number;
  to: number;
  seats: string[];
  until: number;
};

export type Audit = {
  who: string;
  at: number;
  reason: string;
};

export type PendingScan = {
  code: string;
  trip: string;
  date: string;
  stop: number;
};

export type StaffMember = {
  name: string;
  role: Role;
  branch: string;
};

export type ShiftRecord = {
  id: string;
  date: string;
  agent: string;
  amount: number;
};

export type WaitlistEntry = {
  name: string;
  trip: string;
  date: string;
  phone: string;
};

export type PaymentDoc = {
  id: string;
  ticketCode: string;
  booking: string;
  amount: number;
  method: string;
  note: string;
  imageData: string;
  fileName: string;
  uploadedBy: string;
  uploadedAt: number;
};

export type FinanceType = 'Pemasukan' | 'Pengeluaran';
export type FinanceStatus = 'Disetujui' | 'Menunggu' | 'Ditolak';

export type FinanceEntry = {
  id: string;
  date: string;
  type: FinanceType;
  category: string;
  description: string;
  amount: number;
  branch: string;
  tripId?: string;
  receiptImage?: string;
  receiptFileName?: string;
  submittedBy: string;
  status: FinanceStatus;
  createdAt: number;
};

export type State = {
  trips: Trip[];
  tickets: Ticket[];
  holds: Hold[];
  closed: string[];
  audit: Audit[];
  shifts: ShiftRecord[];
  waitlist: WaitlistEntry[];
  paymentDocs: PaymentDoc[];
  finance: FinanceEntry[];
  brand: string;
  pending: PendingScan[];
  conflicts: string[];
  staff: StaffMember[];
};

export type Desk = {
  state: State;
  change: (fn: (s: State) => State, reason?: string) => void;
  trip: Trip;
  selected: (id: string) => void;
  branch: string;
  date: string;
  setDate: (v: string) => void;
  stop: number;
  setStop: (v: number) => void;
  role: Role;
  agent: string;
  shift: string;
  trips: Trip[];
  ticket: (t: Ticket) => void;
  go: (p: string) => void;
  online: boolean;
  resetDemo: () => void;
};

// Production transport contract. The demo adapter is browser-local; the server
// must derive scope from the session and enforce these transitions transactionally.
export interface ServerTransport {
  session(): Promise<{ user: string; branch: string; role: Role }>;
  hold(input: Omit<Hold, 'until'>): Promise<Hold>;
  pay(input: { holdId: string; method: string; idempotencyKey: string }): Promise<Ticket[]>;
  rebook(input: { code: string; holdId: string; reason: string }): Promise<Ticket>;
  sync(input: {
    idempotencyKey: string;
    scans: PendingScan[];
  }): Promise<{ accepted: string[]; conflicts: string[] }>;
}
