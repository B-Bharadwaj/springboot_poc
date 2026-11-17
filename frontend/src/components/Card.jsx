// Rounded surface with a border and a soft shadow.
export default function Card({ as: Tag = 'div', className = '', children, ...rest }) {
  return <Tag className={`card ${className}`.trim()} {...rest}>{children}</Tag>;
}
