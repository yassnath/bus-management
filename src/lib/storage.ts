import { roles, type State } from '../types';
import { seed } from './domain';

export const STORAGE_KEY = 'sejalur-demo-v1';
const BRAND_SEED_KEY = 'sejalur-seed-brand';

export function loadState(): State {
  const defaults = seed();
  try {
    const prevSeedBrand = localStorage.getItem(BRAND_SEED_KEY);
    localStorage.setItem(BRAND_SEED_KEY, defaults.brand);

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<State>;
    const seedChanged = prevSeedBrand !== defaults.brand;
    const isOldDefaultBrand =
      parsed.brand === 'SEJALUR' || parsed.brand === 'ANEM' || parsed.brand === 'ANJEM';

    const validStaff = Array.isArray(parsed.staff) && parsed.staff.every((s) => roles.includes(s.role))
      ? parsed.staff
      : defaults.staff;

    return {
      ...defaults,
      ...parsed,
      brand:
        seedChanged || isOldDefaultBrand
          ? defaults.brand
          : (parsed.brand ?? defaults.brand),
      staff: validStaff,
      paymentDocs: parsed.paymentDocs ?? [],
      finance: parsed.finance ?? defaults.finance,
    };
  } catch {
    return defaults;
  }
}

export function saveState(state: State): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // preview storage may be unavailable
  }
}

export function resetState(): State {
  const fresh = seed();
  saveState(fresh);
  return fresh;
}
