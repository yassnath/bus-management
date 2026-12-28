import { useState } from 'react';
import { formatDateTime } from '../lib/domain';
import { roles, type Desk, type Role } from '../types';
import {
  Field,
  Heading,
  input,
  panel,
  primary,
  secondary,
} from '../components/ui/primitives';

export function Admin(d: Desk) {
  const [brand, setBrand] = useState(d.state.brand);
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('User');
  const [branch, setBranch] = useState('Malang');
  const [reason, setReason] = useState('');
  const [staffReason, setStaffReason] = useState('');
  const [msg, setMsg] = useState('');
  const [staffMsg, setStaffMsg] = useState('');

  return (
    <>
      <Heading title="Pengaturan Koperasi">
        <button
          type="button"
          className={secondary}
          onClick={() => {
            d.resetDemo();
            setBrand('ANJEM');
            setMsg('Data demo dikembalikan ke kondisi awal.');
            setStaffMsg('');
          }}
        >
          Reset data demo
        </button>
      </Heading>

      <div className="grid gap-4 xl:grid-cols-2">
        <form
          className={`${panel} grid gap-3 self-start`}
          onSubmit={(e) => {
            e.preventDefault();
            if (!brand.trim() || !reason.trim()) return;
            d.change(
              (s) => ({ ...s, brand: brand.trim() }),
              `Ubah merek: ${reason.trim()}`,
            );
            setReason('');
            setMsg('Merek tersimpan.');
          }}
        >
          <h2 className="text-xl font-extrabold">Identitas merek</h2>
          <Field label="Nama merek">
            <input
              className={input}
              maxLength={24}
              value={brand}
              required
              onChange={(e) => setBrand(e.target.value)}
            />
          </Field>
          <Field label="Alasan">
            <input
              className={input}
              value={reason}
              required
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
          <button className={primary}>Simpan merek</button>
          {msg && (
            <p role="status" className="font-bold">
              {msg}
            </p>
          )}
        </form>

        <section className={panel}>
          <h2 className="mb-3 text-xl font-extrabold">Akun staf demo</h2>
          {d.state.staff.map((s) => (
            <div
              key={s.name}
              className="flex flex-wrap justify-between gap-2 border-t border-rule py-2"
            >
              <span>
                <b>{s.name}</b> · {s.role} · {s.branch}
              </span>
              <button
                className={secondary}
                onClick={() => {
                  setName(s.name);
                  setRole(s.role);
                  setBranch(s.branch);
                  setStaffMsg('');
                }}
              >
                Edit
              </button>
            </div>
          ))}
          <form
            className="mt-3 grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim() || !staffReason.trim()) return;
              d.change(
                (s) => ({
                  ...s,
                  staff: [
                    ...s.staff.filter(
                      (x) => x.name.toLowerCase() !== name.trim().toLowerCase(),
                    ),
                    { name: name.trim(), role, branch },
                  ],
                }),
                `Perbarui akun ${name.trim()}: ${staffReason.trim()}`,
              );
              setStaffMsg(`Akun ${name.trim()} tersimpan.`);
              setName('');
              setStaffReason('');
            }}
          >
            <Field label="Nama staf">
              <input
                className={input}
                value={name}
                required
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Peran">
              <select
                className={input}
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
              >
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Field label="Cabang">
              <select
                className={input}
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
              >
                <option>Malang</option>
                <option>Surabaya</option>
              </select>
            </Field>
            <Field label="Alasan perubahan akun">
              <input
                className={input}
                value={staffReason}
                required
                onChange={(e) => setStaffReason(e.target.value)}
              />
            </Field>
            <button className={primary}>Simpan akun</button>
            {staffMsg && (
              <p role="status" className="font-bold">
                {staffMsg}
              </p>
            )}
          </form>
        </section>
      </div>

      <section className={`${panel} mt-4`}>
        <h2 className="mb-3 text-xl font-extrabold">Log perubahan sensitif</h2>
        {d.state.audit.length ? (
          d.state.audit.map((a, i) => (
            <div className="border-t border-rule py-2" key={i}>
              <b>{a.who}</b> ·{' '}
              {formatDateTime(a.at)}{' '}
              WIB
              <p>{a.reason}</p>
            </div>
          ))
        ) : (
          <p className="text-muted">Belum ada perubahan.</p>
        )}
      </section>
    </>
  );
}
