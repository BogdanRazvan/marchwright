/**
 * A warlord's banner (spec 0163): a swallowtail cloth in the warlord's colour with one emblem on it, inked on
 * paper like the map's marks. `small` leaves the pole off, for the run's status line.
 */
const BANNERS: Record<string, { readonly cloth: string; readonly emblem: string }> = {
  // Bare undyed cloth: a run without a warlord.
  nobody: { cloth: '#d9cba8', emblem: '' },
  // A crate.
  quartermaster: { cloth: '#c08a3e', emblem: 'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10' },
  // A veil over a falling tear.
  widow: {
    cloth: '#7d7396',
    emblem: 'M5 20V11a7 7 0 0 1 14 0v9M9 20v-8a3 3 0 0 1 6 0v8M12 15c-1.6 2.2-1.6 4 0 4s1.6-1.8 0-4',
  },
  // Two chevrons of rank.
  drillmaster: { cloth: '#5f86a8', emblem: 'M4 11l8-7 8 7M4 19l8-7 8 7' },
  // One sword, point up.
  champion: { cloth: '#c4553b', emblem: 'M12 2l2 3v10h-4V5zM7 15h10M12 15v6M10 21h4' },
  // Scales.
  moneylender: { cloth: '#d3aa3c', emblem: 'M12 3v17M8 21h8M4 7h16M4 7l-2.5 6h5zM20 7l-2.5 6h5z' },
  // A cut stone in rays.
  relic_bearer: { cloth: '#4f9c94', emblem: 'M7 9h10l3 4-8 8-8-8zM7 9l5 12 5-12M12 5V2M6 6L4 4M18 6l2-2' },
  // A heart with a stitch across it.
  surgeon: {
    cloth: '#79a35c',
    emblem: 'M12 20C4 14 3 10 4.5 7.5S10 5 12 9c2-4 6-4 7.5-1.5S20 14 12 20M8 12h8M10 10v4M14 10v4',
  },
  // A horn with its sound.
  herald: {
    cloth: '#b7718c',
    emblem: 'M3 10v4h4l8 5V5l-8 5zM18 9c1.4 1.8 1.4 4.2 0 6M20.5 6.5c2.6 3.3 2.6 7.7 0 11',
  },
};

export function WarlordBanner({ id, size, small = false }: { id: string; size: number; small?: boolean }) {
  const b = BANNERS[id];
  if (!b) return null;
  return (
    <svg
      className="warlord-banner"
      viewBox={small ? '8 8 48 60' : '0 0 64 84'}
      width={small ? size * 0.8 : size * 0.76}
      height={size}
      aria-hidden="true"
    >
      {!small && <path className="wb-pole" d="M4 7h56M32 7V2" />}
      <path className="wb-cloth" style={{ fill: b.cloth }} d="M10 9h44v56l-22-11-22 11z" />
      <path className="wb-hem" d="M14 13h36v45.5L32 49.5 14 58.5z" />
      <path className="wb-emblem" d={b.emblem} transform="translate(17 15) scale(1.25)" />
    </svg>
  );
}
