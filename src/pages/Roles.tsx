import { useState, type FormEvent } from 'react';
import { scopes } from '../lib/constants';
import { roles, type Desk, type Role } from '../types';
import {
  Field,
  Heading,
  input,
  panel,
  primary,
  secondary,
} from '../components/ui/primitives';
import { Icon } from '../components/visual/Icon';

const roleMeta: Record<
  Role,
  { desc: string; badge: string }
> = {
  User: {
    desc: 'Penumpang terdaftar: lihat ringkasan dashboard pribadi dan upload bukti pembayaran.',
    badge: 'bg-sky-100 text-sky-900 border-sky-400',
  },
  Admin: {
    desc: 'Akses penuh ke seluruh fitur: dashboard, keberangkatan, penumpang, keuangan, role, dan pengaturan.',
    badge: 'bg-teal-100 text-teal-900 border-teal-400',
  },
  Driver: {
    desc: 'Lihat ringkasan dashboard armada, jadwal keberangkatan, manifest, dan upload nota pengeluaran.',
    badge: 'bg-orange-100 text-orange-900 border-orange-400',
  },
  Bendahara: {
    desc: 'Kelola pemasukan & pengeluaran, verifikasi bukti bayar user, setoran, dan laporan keuangan.',
    badge: 'bg-violet-100 text-violet-900 border-violet-400',
  },
  Koordinator: {
    desc: 'Koordinasi keberangkatan, manifest, penumpang, armada & jadwal, bukti bayar, serta laporan.',
    badge: 'bg-amber-100 text-amber-900 border-amber-400',
  },
};

const routeLabels: Array<[string, string]> = [
  ['/', 'Dashboard'],
  ['/keberangkatan', 'Keberangkatan'],
  ['/manifest', 'Manifest'],
  ['/penumpang', 'Penumpang'],
  ['/armada', 'Armada & Jadwal'],
  ['/keuangan', 'Pemasukan & Pengeluaran'],
  ['/pengeluaran', 'Upload Pengeluaran'],
  ['/dokumentasi', 'Pembayaran'],
  ['/peran', 'Manajemen Role'],
  ['/setoran', 'Setoran'],
  ['/laporan', 'Laporan'],
  ['/pengaturan', 'Pengaturan'],
];

export function Roles(
  d: Desk & { onSwitchRole?: (r: Role) => void },
) {
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('User');
  const [branch, setBranch] = useState(d.branch || 'Malang');
  const [msg, setMsg] = useState('');

  const canManage = d.role === 'Admin';

  const saveStaff = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    d.change(
      (s) => ({
        ...s,
        staff: [
          ...s.staff.filter((x) => x.name.toLowerCase() !== trimmed.toLowerCase()),
          { name: trimmed, role, branch },
        ],
      }),
      `Atur role ${trimmed} menjadi ${role} (${branch})`,
    );
    setMsg(`Role untuk ${trimmed} disimpan sebagai ${role}.`);
    setName('');
  };

  const removeStaff = (staffName: string) => {
    d.change(
      (s) => ({
        ...s,
        staff: s.staff.filter((x) => x.name !== staffName),
      }),
      `Hapus akun staf ${staffName}`,
    );
    setMsg(`Akun ${staffName} dihapus.`);
  };

  return (
    <>
      <Heading title="Manajemen Role & Hak Akses" />

      {/* Role Cards Grid */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {roles.map((r) => {
          const active = d.role === r;
          const meta = roleMeta[r];
          const count = d.state.staff.filter((s) => s.role === r).length;
          return (
            <div
              key={r}
              className={`${panel} flex flex-col justify-between gap-3 transition ${active ? 'border-action ring-2 ring-action/20' : 'hover:border-action'
                }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${meta.badge}`}
                  >
                    <Icon name="shield" size={13} />
                    {r}
                  </span>
                  {active && (
                    <span className="rounded-full bg-action px-2 py-0.5 text-[11px] font-extrabold text-white">
                      AKTIF
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-muted">{meta.desc}</p>
              </div>
              <div className="flex items-center justify-between border-t border-rule pt-2.5 text-xs">
                <span className="font-bold text-ink">
                  {count} staf · {scopes[r].length} halaman
                </span>
                {d.onSwitchRole && !active && (
                  <button
                    type="button"
                    onClick={() => d.onSwitchRole?.(r)}
                    className="font-extrabold text-action hover:underline"
                  >
                    Pakai role
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.35fr]">
        {/* Staff Role Assignment */}
        <section className={panel}>
          <h2 className="mb-1 text-xl font-extrabold">Daftar Staf &amp; Role</h2>
          <p className="mb-4 text-xs text-muted">
            {canManage
              ? 'Tambah atau ubah role dan cabang pengguna terdaftar.'
              : 'Hanya Admin yang dapat mengubah penugasan role.'}
          </p>

          <div className="divide-y divide-rule rounded-lg border-[1.5px] border-rule">
            {d.state.staff.map((s) => (
              <div
                key={s.name}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
              >
                <div>
                  <div className="font-extrabold text-ink">{s.name}</div>
                  <div className="text-xs text-muted">
                    {s.role} · Cabang {s.branch}
                  </div>
                </div>
                {canManage && (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      className="rounded-lg border-[1.5px] border-rule bg-white px-2.5 py-1 text-xs font-bold hover:border-action"
                      onClick={() => {
                        setName(s.name);
                        setRole(s.role);
                        setBranch(s.branch);
                        setMsg('');
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus ${s.name}`}
                      className="rounded-lg border-[1.5px] border-[#d48c82] bg-[#fff5f3] px-2 py-1 text-xs font-bold text-[#9a2e22] hover:bg-[#ffe4df]"
                      onClick={() => removeStaff(s.name)}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {canManage && (
            <form className="mt-4 grid gap-3 border-t border-rule pt-4" onSubmit={saveStaff}>
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-action">
                Tambah / Perbarui Role Staf
              </h3>
              <Field label="Nama Staf">
                <input
                  className={input}
                  placeholder="Contoh: Budi"
                  value={name}
                  required
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Role">
                  <select
                    className={input}
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Cabang">
                  <select
                    className={input}
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                  >
                    <option value="Malang">Malang</option>
                    <option value="Surabaya">Surabaya</option>
                  </select>
                </Field>
              </div>
              <button className={primary}>Simpan Penugasan Role</button>
              {msg && (
                <p
                  role="status"
                  className="rounded-lg border-[1.5px] border-emerald-400 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900"
                >
                  {msg}
                </p>
              )}
            </form>
          )}
        </section>

        {/* Permission Matrix */}
        <section className={panel}>
          <h2 className="mb-1 text-xl font-extrabold">Matriks Akses Halaman</h2>
          <p className="mb-4 text-xs text-muted">
            Ringkasan halaman yang dapat diakses oleh masing-masing role.
          </p>
          <div className="overflow-x-auto rounded-lg border-[1.5px] border-rule">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead className="bg-paper text-ink">
                <tr className="border-b-[1.5px] border-rule">
                  <th className="px-3 py-2.5 font-extrabold">Halaman</th>
                  {roles.map((r) => (
                    <th key={r} className="px-2 py-2.5 text-center font-extrabold">
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {routeLabels.map(([routePath, label]) => (
                  <tr key={routePath} className="hover:bg-paper/60">
                    <td className="px-3 py-2.5 font-bold text-ink">{label}</td>
                    {roles.map((r) => {
                      const has = scopes[r].includes(routePath);
                      return (
                        <td key={r} className="px-2 py-2.5 text-center">
                          {has ? (
                            <span className="inline-grid size-5 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                              <Icon name="check" size={13} />
                            </span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
