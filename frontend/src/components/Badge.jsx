// Pill label. Tones: neutral (default), accent, success, warning, danger, info.
export default function Badge({ tone, children }) {
  return <span className={tone ? `badge badge-${tone}` : 'badge'}>{children}</span>;
}

// USER is grey and ADMIN is indigo, everywhere in the app.
export function RoleBadge({ role }) {
  return <Badge tone={role === 'ADMIN' ? 'accent' : undefined}>{role}</Badge>;
}
