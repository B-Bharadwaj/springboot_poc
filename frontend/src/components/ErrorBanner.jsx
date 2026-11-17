import Alert from './Alert.jsx';

// Shows a {type, text} banner object as an Alert, or nothing.
export default function ErrorBanner({ banner, onClose }) {
  if (!banner) return null;
  return <Alert type={banner.type} onClose={onClose}>{banner.text}</Alert>;
}
