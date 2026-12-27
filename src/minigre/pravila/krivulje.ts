/** Ravninske krivulje za vzorce okraševanja in poti testa. Enote so metri; +x desno, +z proti igralcu. */
export interface T2 { x: number; z: number }

/** Gladka krivulja skozi točke (Catmull-Rom), enakomerno vzorčena na `korak` metrov. */
export function gladko(t: readonly T2[], korak: number, zaprta = false): T2[] {
  const n = t.length, k = zaprta ? n : n - 1, gosto: T2[] = [];
  const g = (i: number): T2 => (zaprta ? t[((i % n) + n) % n]! : t[Math.min(n - 1, Math.max(0, i))]!);
  for (let i = 0; i < k; i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    for (let j = 0; j < 16; j++) {
      const u = j / 16, u2 = u * u, u3 = u2 * u;
      const f = (p: number, q: number, r: number, s: number): number =>
        0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u2 + (3 * q - p - 3 * r + s) * u3);
      gosto.push({ x: f(a.x, b.x, c.x, d.x), z: f(a.z, b.z, c.z, d.z) });
    }
  }
  gosto.push({ ...g(k) });
  return enakomerno(gosto, korak);
}

/** Prevzorči lomljenko na enake razmike; začetek in konec se ohranita. */
export function enakomerno(t: readonly T2[], korak: number): T2[] {
  const s = [0];
  for (let i = 1; i < t.length; i++) s.push(s[i - 1]! + Math.hypot(t[i]!.x - t[i - 1]!.x, t[i]!.z - t[i - 1]!.z));
  const L = s[s.length - 1]!, n = Math.max(1, Math.round(L / korak)), ven: T2[] = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const c = (L * i) / n;
    while (j < t.length - 2 && s[j + 1]! < c) j++;
    const d = s[j + 1]! - s[j]!, u = d > 0 ? (c - s[j]!) / d : 0;
    ven.push({ x: t[j]!.x + (t[j + 1]!.x - t[j]!.x) * u, z: t[j]!.z + (t[j + 1]!.z - t[j]!.z) * u });
  }
  return ven;
}

export function parametricno(f: (u: number) => T2, korak: number, n = 240): T2[] {
  return enakomerno(Array.from({ length: n + 1 }, (_, i) => f(i / n)), korak);
}

export const srce = (m: number) => (u: number): T2 => {
  const t = u * Math.PI * 2, s = Math.sin(t);
  return { x: (m * 16 * s * s * s) / 17, z: (-m * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5)) / 17 };
};
