const LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];

// A hint only: the backend rule is just 8 to 72 characters.
export function passwordStrength(password) {
  if (password.length < 8) return { score: 1, label: 'Too short (minimum 8)' };
  if (password.length > 72) return { score: 1, label: 'Too long (maximum 72)' };
  const points = [
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const score = Math.min(4, 1 + points);
  return { score, label: LABELS[score] };
}
