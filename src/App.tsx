import { useEffect, useRef, useState } from 'react';
import { scopes } from './lib/constants';
import { activeShift, dateLabel, day, formatDate, money, route } from './lib/domain';
import { loadState, resetState, saveState, STORAGE_KEY } from './lib/storage';
import { roles, type Desk, type Role, type Ticket } from './types';
import { Heading, Modal, primary } from './components/ui/primitives';
import { Icon } from './components/visual/Icon';
import { DashboardOverview } from './pages/DashboardOverview';
import { Dashboard } from './pages/Dashboard';
import { Manifest } from './pages/Manifest';
import { PassengerList } from './pages/PassengerList';
import { Settlement } from './pages/Settlement';
import { Reports } from './pages/Reports';
import { Fleet } from './pages/Fleet';
import { Admin } from './pages/Admin';
import { PaymentDocs } from './pages/PaymentDocs';
import { Login } from './pages/Login';
import { Roles } from './pages/Roles';
import { ExpenseUpload } from './pages/ExpenseUpload';
import { FinanceAdmin } from './pages/FinanceAdmin';

const nav = [
  [
    'OPERASIONAL',
    [
      ['/', 'Dashboard', 'dashboard', 'text-amber'],
      ['/keberangkatan', 'Keberangkatan', 'board', 'text-sky-300'],
      ['/manifest', 'Manifest', 'list', 'text-indigo-300'],
      ['/penumpang', 'Penumpang', 'users', 'text-cyan-300'],
      ['/armada', 'Armada & Jadwal', 'bus', 'text-orange-300'],
    ],
  ],
  [
    'MANAJEMEN',
    [
      ['/keuangan', 'Pemasukan & Keluar', 'wallet', 'text-emerald-300'],
      ['/pengeluaran', 'Upload Pengeluaran', 'upload', 'text-orange-300'],
      ['/dokumentasi', 'Pembayaran', 'image', 'text-rose-300'],
      ['/peran', 'Role & Akses', 'shield', 'text-cyan-300'],
      ['/setoran', 'Setoran', 'wallet', 'text-teal-300'],
      ['/laporan', 'Laporan', 'chart', 'text-violet-300'],
      ['/pengaturan', 'Pengaturan', 'settings', 'text-teal-300'],
    ],
  ],
] as const;

const AUTH_KEY = 'sejalur-auth-v1';
const readPath = () => location.pathname.replace(/\/$/, '') || '/';

function loadAuth(): { loggedIn: boolean; user: string; role: Role; branch: string } {
  try {
    const raw = sessionStorage.getItem(AUTH_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { loggedIn: boolean; user: string; role: Role; branch: string };
      if (roles.includes(parsed.role)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return { loggedIn: false, user: 'Nara', role: 'Admin', branch: 'Malang' };
}

export default function App() {
  const initialAuth = loadAuth();
  const [state, setState] = useState(loadState);
  const [loggedIn, setLoggedIn] = useState(initialAuth.loggedIn);
  const [role, setRole] = useState<Role>(initialAuth.role);
  const [branch, setBranch] = useState(initialAuth.branch);
  const [user, setUser] = useState(initialAuth.user);
  const [path, setPath] = useState(readPath);
  const [tripId, setTrip] = useState('SL-071');
  const [date, setDate] = useState(day);
  const [stop, setStop] = useState(0);
  const [shown, setShown] = useState<Ticket | null>(null);
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileMenu) return;
    const onPointer = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenu(false);
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [profileMenu]);

  const go = (p: string) => {
    if (location.pathname !== p) history.pushState({}, '', p);
    setPath(p);
    setMenu(false);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        AUTH_KEY,
        JSON.stringify({ loggedIn, user, role, branch }),
      );
    } catch {
      // ignore storage errors
    }
  }, [loggedIn, user, role, branch]);

  useEffect(() => {
    const pop = () => {
      setPath(readPath());
      setMenu(false);
    };
    const network = () => setOnline(navigator.onLine);
    const sync = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue));
        } catch {
          // ignore invalid records
        }
      }
    };
    window.addEventListener('popstate', pop);
    window.addEventListener('online', network);
    window.addEventListener('offline', network);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('popstate', pop);
      window.removeEventListener('online', network);
      window.removeEventListener('offline', network);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const agent = user;

  const change: Desk['change'] = (fn, reason) =>
    setState((prev) => {
      const next = fn(prev);
      return reason && next !== prev
        ? {
          ...next,
          audit: [{ who: `${user} · ${role}`, at: Date.now(), reason }, ...next.audit],
        }
        : next;
    });

  const resetDemo = () => {
    setState(resetState());
    setTrip('SL-071');
    setDate(day());
    setStop(0);
    setShown(null);
  };

  if (!loggedIn) {
    return (
      <Login
        brand={state.brand}
        staff={state.staff}
        onLogin={(acc) => {
          setUser(acc.name);
          setRole(acc.role);
          setBranch(acc.branch);
          setLoggedIn(true);
          const allowedPaths = scopes[acc.role];
          if (!allowedPaths.includes(path) || path === '/login' || path === '/pesan') {
            go(allowedPaths[0]);
          }
        }}
      />
    );
  }

  const allowed = scopes[role];

  const trips = state.trips.filter((t) => {
    if (t.branch !== branch) return false;
    if (role === 'Driver') {
      const hasUserTrip = state.trips.some(
        (x) => x.branch === branch && x.driver.toLowerCase() === user.toLowerCase(),
      );
      return hasUserTrip
        ? t.driver.toLowerCase() === user.toLowerCase()
        : t.driver === (branch === 'Malang' ? 'Wahyu' : 'Eko');
    }
    return true;
  });

  const trip = trips.find((t) => t.id === tripId) ?? trips[0] ?? state.trips[0];

  const d: Desk = {
    state,
    change,
    trip,
    selected: (id) => {
      setTrip(id);
      setStop(0);
    },
    branch,
    date,
    setDate,
    stop,
    setStop,
    role,
    agent,
    shift: activeShift(state, agent),
    trips,
    ticket: setShown,
    go,
    online,
    resetDemo,
  };

  const chooseRole = (r: Role) => {
    setRole(r);
    setShown(null);
    setStop(0);
    if (!scopes[r].includes(path)) go(scopes[r][0]);
  };

  const screen = !allowed.includes(path) ? (
    <>
      <Heading
        title="Akses tidak tersedia"
        description="Halaman ini tidak tersedia untuk peran demo yang aktif."
      />
      <button className={primary} onClick={() => go(allowed[0])}>
        Kembali ke ruang kerja
      </button>
    </>
  ) : path === '/' ? (
    <DashboardOverview {...d} />
  ) : path === '/keberangkatan' ? (
    <Dashboard {...d} />
  ) : path === '/manifest' ? (
    <Manifest {...d} />
  ) : path === '/penumpang' ? (
    <PassengerList {...d} />
  ) : path === '/keuangan' ? (
    <FinanceAdmin {...d} />
  ) : path === '/pengeluaran' ? (
    <ExpenseUpload {...d} />
  ) : path === '/dokumentasi' ? (
    <PaymentDocs {...d} />
  ) : path === '/peran' ? (
    <Roles {...d} onSwitchRole={chooseRole} />
  ) : path === '/setoran' ? (
    <Settlement {...d} />
  ) : path === '/laporan' ? (
    <Reports {...d} />
  ) : path === '/pengaturan' ? (
    <Admin {...d} />
  ) : (
    <Fleet {...d} />
  );

  return (
    <div
      className={`min-h-dvh transition-[grid-template-columns] duration-200 lg:grid ${collapsed ? 'lg:grid-cols-[76px_minmax(0,1fr)]' : 'lg:grid-cols-[248px_minmax(0,1fr)]'
        }`}
    >
      <aside
        data-no-print
        className={`${menu ? 'flex' : 'hidden'
          } fixed inset-y-0 left-0 z-30 w-[min(86vw,270px)] flex-col overflow-y-auto border-r border-[#124b50] bg-ink text-[#e6f2ef] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-auto`}
      >
        <div
          className={`flex items-center gap-2.5 pt-6 pb-5 ${collapsed ? 'px-5 lg:justify-center lg:px-2' : 'px-5'
            }`}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-amber text-ink">
            <Icon name="bus" size={23} />
          </span>
          <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
            <div className="break-words font-display text-[29px] leading-[.93] font-bold italic tracking-wide text-white">
              {state.brand}
            </div>
            <div className="mt-1 text-xs font-extrabold tracking-[.10em] text-[#9ee4d2]">
              BUS
            </div>
          </div>
          <button
            className="ml-auto grid size-11 shrink-0 place-items-center text-white lg:hidden"
            aria-label="Tutup navigasi"
            onClick={() => setMenu(false)}
          >
            <Icon name="close" />
          </button>
        </div>

        {/*<div
          title={`Cabang ${branch}`}
          className={`mb-4 flex items-center gap-2 rounded-lg border border-[#1d5e63] bg-[#0b494f] text-white ${
            collapsed ? 'mx-4 px-2.5 lg:mx-2.5 lg:justify-center lg:px-1.5 lg:py-2.5' : 'mx-4 px-2.5'
          }`}
        >
          <Icon name="pin" size={17} className="shrink-0 text-amber" />
          <label className="sr-only" htmlFor="branch">
            Cabang
          </label>
          <select
            id="branch"
            value={branch}
            onChange={(e) => {
              setBranch(e.target.value);
              setStop(0);
              setShown(null);
            }}
            className={`min-h-11 min-w-0 flex-1 bg-transparent font-extrabold text-white [&>option]:text-ink ${
              collapsed ? 'lg:hidden' : ''
            }`}
          >
            <option value="Malang">Cabang Malang</option>
            <option value="Surabaya">Cabang Surabaya</option>
          </select>
        </div>*/}

        <nav
          aria-label="Navigasi staf"
          className={`grid gap-4 ${collapsed ? 'px-4 lg:px-2.5' : 'px-4'}`}
        >
          {nav.map(
            ([group, items]) =>
              items.some(([p]) => allowed.includes(p)) && (
                <div key={group}>
                  <p
                    className={`mb-2 px-2 text-xs font-extrabold tracking-[.14em] text-[#8ec8bc] ${collapsed ? 'lg:hidden' : ''
                      }`}
                  >
                    {group}
                  </p>
                  {items
                    .filter(([p]) => allowed.includes(p))
                    .map(([p, label, icon, iconColor]) => (
                      <a
                        key={p}
                        href={p}
                        title={label}
                        aria-current={path === p ? 'page' : undefined}
                        onClick={(e) => {
                          e.preventDefault();
                          go(p);
                        }}
                        className={`mb-0.5 flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 font-bold transition ${collapsed ? 'lg:justify-center lg:px-0' : ''
                          } ${path === p
                            ? 'bg-[#12595e] text-white'
                            : 'text-[#cce3de] hover:bg-[#0d4a4f] hover:text-white'
                          }`}
                      >
                        <Icon name={icon} size={18} className={iconColor} />
                        <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
                        {path === p && (
                          <span
                            className={`ml-auto h-4 w-1 rounded-full bg-amber ${collapsed ? 'lg:hidden' : ''
                              }`}
                          />
                        )}
                      </a>
                    ))}
                </div>
              ),
          )}
        </nav>

        <div className={`mt-auto grid gap-2.5 pt-5 pb-4 ${collapsed ? 'px-4 lg:px-2.5' : 'px-4'}`}>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Perbesar menu sidebar' : 'Perkecil menu sidebar'}
            title={collapsed ? 'Perbesar menu' : 'Perkecil menu'}
            className={`hidden min-h-10 w-full items-center gap-2.5 rounded-lg border-[1.5px] border-amber bg-amber text-xs font-extrabold text-ink shadow-xs transition hover:border-[#ffd073] hover:bg-[#ffd073] lg:flex ${collapsed ? 'justify-center px-0' : 'px-2.5'
              }`}
          >
            <Icon
              name="chevron"
              size={16}
              className={`transition-transform duration-200 ${collapsed ? '' : 'rotate-180'}`}
            />
            <span className={collapsed ? 'lg:hidden' : ''}>Perkecil Menu</span>
          </button>
        </div>
      </aside>

      {menu && (
        <button
          data-no-print
          tabIndex={-1}
          aria-label="Tutup navigasi"
          className="fixed inset-0 z-20 bg-ink/50 lg:hidden"
          onClick={() => setMenu(false)}
        />
      )}

      <div className="min-w-0 overflow-x-clip">
        <header data-no-print className="relative z-20 border-b-[1.5px] border-rule bg-white">
          <div className="mx-auto flex min-h-[65px] max-w-[1520px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-7 2xl:px-9">
            <div className="flex min-w-0 items-center gap-2">
              <button
                aria-label="Buka navigasi"
                aria-expanded={menu}
                className="grid size-11 shrink-0 place-items-center rounded-lg border-[1.5px] border-rule lg:hidden"
                onClick={() => setMenu(true)}
              >
                <Icon name="menu" />
              </button>
              <span className="font-extrabold">Ruang Kerja</span>
              <Icon name="chevron" size={13} />
              <span className="hidden font-semibold text-muted sm:inline">
                {nav.flatMap((x) => x[1].map((y) => y)).find((x) => x[0] === path)?.[1] ??
                  'Demo'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <div className="hidden items-center gap-2 text-muted md:flex">
                <Icon name="calendar" size={17} className="text-teal-600" />
                {dateLabel(day())}
              </div>
              <label className="flex items-center gap-1 rounded-lg border-[1.5px] border-rule bg-paper px-2 font-bold">
                <span className="sr-only">Peran aktif</span>
                <select
                  value={role}
                  onChange={(e) => chooseRole(e.target.value as Role)}
                  className="min-h-11 max-w-[130px] bg-transparent sm:max-w-[155px]"
                >
                  {roles.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>

              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  aria-expanded={profileMenu}
                  aria-haspopup="menu"
                  onClick={() => setProfileMenu((v) => !v)}
                  className="flex min-h-11 items-center gap-2 rounded-lg border-[1.5px] border-rule bg-white px-2.5 py-1 text-left transition hover:border-action hover:bg-paper"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-amber text-xs font-extrabold text-ink">
                    {user.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="hidden leading-tight sm:block">
                    <b className="block text-xs font-extrabold text-ink">{user}</b>
                    <span className="block text-[11px] font-semibold text-muted">{role}</span>
                  </span>
                  <Icon
                    name="down"
                    size={15}
                    className={`text-muted transition-transform ${profileMenu ? 'rotate-180' : ''}`}
                  />
                </button>

                {profileMenu && (
                  <div
                    role="menu"
                    className="absolute right-0 z-40 mt-2 w-52 overflow-hidden rounded-xl border-[1.5px] border-rule bg-white p-1.5 shadow-lg"
                  >
                    <div className="border-b border-rule px-2.5 py-2">
                      <b className="block truncate text-sm text-ink">{user}</b>
                      <span className="block text-xs font-semibold text-muted">
                        {role} · Cabang {branch}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenu(false);
                        setLoggedIn(false);
                        setMenu(false);
                      }}
                      className="mt-1 flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-extrabold text-rose-700 hover:bg-rose-50"
                    >
                      <Icon name="logout" size={15} />
                      Keluar (Logout)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1520px] px-3.5 pt-5 pb-10 sm:px-7 sm:pt-8 2xl:px-9">
          {screen}
        </main>
      </div>

      {shown && (() => {
        const shownTrip = state.trips.find((x) => x.id === shown.trip) ?? trip;
        return (
          <Modal title="Detail Penumpang" onClose={() => setShown(null)}>
            <div className="grid gap-2.5 rounded-xl border-[1.5px] border-rule bg-white p-4 text-sm">
              <div className="flex items-center justify-between gap-2 border-b border-rule pb-2">
                <b className="text-lg text-ink">{shown.name}</b>
                <span className="rounded-full border border-rule bg-paper px-2.5 py-0.5 text-xs font-extrabold">
                  Kursi {shown.seat}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted">Armada</span>
                  <b className="block text-ink">{shownTrip.bus} ({shownTrip.time} WIB)</b>
                </div>
                <div>
                  <span className="text-muted">Tanggal</span>
                  <b className="block text-ink">{formatDate(shown.date)}</b>
                </div>
                <div>
                  <span className="text-muted">Rute</span>
                  <b className="block text-ink">
                    {route(shownTrip)[shown.from]} → {route(shownTrip)[shown.to]}
                  </b>
                </div>
                <div>
                  <span className="text-muted">Status</span>
                  <b className="block text-ink">{shown.cancelled ? 'Dibatalkan' : shown.status}</b>
                </div>
                <div>
                  <span className="text-muted">Pembayaran</span>
                  <b className="block text-ink">{shown.method} · {money(shown.amount)}</b>
                </div>
                <div>
                  <span className="text-muted">Telepon</span>
                  <b className="block text-ink">{shown.phone.slice(0, 4)}••••{shown.phone.slice(-3)}</b>
                </div>
              </div>
            </div>
          </Modal>
        );
      })()}
    </div>
  );
}
