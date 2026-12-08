import { characters } from '../content/characters';
const by = new Map(characters.map((c) => [c.id, c]));
const factions = [...new Set(characters.map((c) => c.faction))];
const isPlayable = (c: (typeof characters)[number]) => c.pool === 'player' || c.pool === undefined;
const order: string[] = [];
const evolved = new Set(characters.flatMap((c) => c.upgrade ?? []));
for (const f of factions)
  for (const c of characters)
    if (c.faction === f && c.stars === 1 && !evolved.has(c.id) && isPlayable(c)) {
      for (
        let u: (typeof characters)[number] | undefined = c;
        u;
        u = u.upgrade?.[0] ? by.get(u.upgrade[0]) : undefined
      )
        order.push(u.id);
    }
const arg = process.argv[2];
if (!arg) {
  console.log(factions.join(','));
  console.log(
    order.map((id) => `${by.get(id)!.faction}:${id}(${by.get(id)!.stars}★ ${by.get(id)!.rarity})`).join('\n'),
  );
} else {
  const u = by.get(arg)!;
  const peers = order.map((id) => by.get(id)!).filter((c) => c.stars === u.stars && c.rarity === u.rarity);
  console.log('peers', peers.length, peers.map((p) => p.id).join(','));
  // Stat power: sqrt(effective health x damage per second), the peer median = 100.
  const K = 100;
  const raw = (c: (typeof characters)[number]): number => {
    const st = c.stats;
    const ehp = st.maxHp * ((0.5 * (K + st.armor)) / K + (0.5 * (K + st.magicResist)) / K);
    return Math.sqrt(ehp * st.attackDamage * st.attackSpeed);
  };
  const rs = peers.map((p) => raw(p)).sort((a, b) => a - b);
  const m = rs.length % 2 ? rs[(rs.length - 1) / 2]! : (rs[rs.length / 2 - 1]! + rs[rs.length / 2]!) / 2;
  console.log(
    'STATRANK ' +
      peers
        .map((p) => ({ id: p.id, s: Math.round((raw(p) / m) * 100) }))
        .sort((a, b) => b.s - a.s)
        .map((x) => `${x.id}:${x.s}`)
        .join(' '),
  );
  const keys = Object.keys(u.stats) as (keyof typeof u.stats)[];
  for (const k of keys) {
    const vals = peers
      .map((p) => ({ id: p.id, v: (p.stats as Record<string, number>)[k] ?? 0 }))
      .sort((a, b) => a.v - b.v);
    const n = vals.length;
    const med = n % 2 ? vals[(n - 1) / 2]!.v : (vals[n / 2 - 1]!.v + vals[n / 2]!.v) / 2;
    const max = k === 'maxMana' ? (vals.filter((x) => x.v > 0)[0] ?? vals[0]!) : vals[n - 1]!;
    const v = (u.stats as Record<string, number>)[k] ?? 0;
    const pct = (a: number, b: number) =>
      b === 0 ? '—' : `${a - b >= 0 ? '+' : ''}${Math.round(((a - b) / b) * 100)}%`;
    const d = (a: number, b: number) => `${a - b >= 0 ? '+' : ''}${+(a - b).toFixed(2)}`;
    console.log([k, v, med, d(v, med), pct(v, med), max.v, max.id, d(v, max.v), pct(v, max.v)].join(' | '));
  }
}
