import { useState, type FormEvent } from 'react';
import type { Role, StaffMember } from '../types';
import { Field, input, primary } from '../components/ui/primitives';
import { BusArt } from '../components/visual/BusArt';
import { Icon } from '../components/visual/Icon';

type LoginProps = {
  brand: string;
  staff: StaffMember[];
  onLogin: (account: { name: string; role: Role; branch: string }) => void;
};

export function Login({ brand, staff, onLogin }: LoginProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Masukkan nama user.');
      return;
    }
    if (password !== '123456') {
      setError('Password salah. Gunakan PIN demo: 123456.');
      return;
    }
    const matched = staff.find(
      (s) => s.name.toLowerCase() === trimmed.toLowerCase(),
    );
    onLogin({
      name: matched?.name ?? trimmed,
      role: matched?.role ?? 'User',
      branch: matched?.branch ?? 'Malang',
    });
  };

  return (
    <div className="min-h-dvh bg-paper text-ink flex items-center justify-center p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border-[1.5px] border-rule bg-white shadow-[0_8px_24px_rgba(7,59,64,0.10)]">
        {/* Bus Illustration Header */}
        <div className="relative isolate bg-ink px-5 pt-5 pb-0 text-[#fffcf1]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[repeating-linear-gradient(120deg,transparent_0px,transparent_44px,#ffffff0d_45px,transparent_46px)]"
          />
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-amber text-ink">
                <Icon name="bus" size={18} />
              </span>
              <span className="font-display text-2xl leading-none font-bold italic tracking-wide">
                {brand}
              </span>
            </div>
            <span className="text-[11px] font-extrabold tracking-[.14em] text-[#9ee4d2]">
              BUS
            </span>
          </div>
          <div className="overflow-hidden">
            <div className="[animation:bus-cruise_4.5s_ease-in-out_infinite]">
              <BusArt brand={brand} animateWheels />
            </div>
          </div>
          {/* Road Surface */}
          <div
            aria-hidden="true"
            className="-mx-5 mt-[-6px] border-t-2 border-[#3a686c] bg-[#0b2326] px-4 py-2.5"
          >
            <div className="h-[3px] w-full bg-[repeating-linear-gradient(90deg,#ffbe45_0px,#ffbe45_22px,transparent_22px,transparent_40px)] opacity-85" />
          </div>
        </div>

        {/* Simple User & Password Form */}
        <form className="grid gap-3.5 p-5 sm:p-6" onSubmit={handleSubmit}>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">
              Masuk Ruang Kerja
            </h1>
            <p className="mt-0.5 text-xs text-muted">
              User demo: <b>Nara</b> (Admin), <b>Dimas</b> (Koordinator), <b>Wahyu</b> (Driver), <b>Sinta</b> (Bendahara), <b>Budi</b> (User) · Password: <b>123456</b>
            </p>
          </div>

          <Field label="User">
            <input
              className={input}
              placeholder="Nama staf (misal: Nara)"
              autoComplete="username"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              required
            />
          </Field>

          <Field label="Password">
            <input
              className={input}
              type="password"
              placeholder="••••••"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              required
            />
          </Field>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[#d48c82] bg-[#fff0eb] px-3 py-2 text-xs font-bold text-[#80271d]"
            >
              {error}
            </p>
          )}

          <button className={`${primary} mt-1 w-full`}>
            Masuk <Icon name="arrow" size={17} />
          </button>

          {/*<p className="border-t border-rule pt-3 text-center text-xs font-medium text-muted">
            Sistem internal koperasi · Hanya untuk staf &amp; pengurus terdaftar
          </p>*/}
        </form>
      </div>
    </div>
  );
}
