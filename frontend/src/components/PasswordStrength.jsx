import { passwordStrength } from '../passwordStrength.js';

// Four bars and a word; shown only once something is typed.
export default function PasswordStrength({ password }) {
  if (!password) return null;
  const { score, label } = passwordStrength(password);
  return (
    <div className="strength" data-score={score} aria-live="polite">
      <div className="strength-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => <span key={n} className={n <= score ? 'on' : ''} />)}
      </div>
      <span>Strength: {label}</span>
    </div>
  );
}
