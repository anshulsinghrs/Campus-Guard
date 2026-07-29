// Deterministic initials avatar. Colour comes from the user's seeded
// avatarColor, falling back to a hash of the name.
const PALETTE = ['#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#16a34a', '#0891b2', '#ca8a04'];

export default function Avatar({ name = '?', color, size = 36 }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const bg = color || PALETTE[hash % PALETTE.length];
  return (
    <span
      className="avatar"
      style={{ background: bg, width: size, height: size, fontSize: size * 0.4 }}
      title={name}
    >
      {initials || '?'}
    </span>
  );
}
