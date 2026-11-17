// Variants: primary (default), secondary, ghost, danger. loading shows a spinner.
export default function Button({
  variant = 'primary', size, block, loading, disabled, type = 'button', className = '', children, ...rest
}) {
  const classes = [
    'btn',
    variant !== 'primary' && `btn-${variant}`,
    size === 'sm' && 'btn-sm',
    block && 'btn-block',
    className,
  ].filter(Boolean).join(' ');

  return (
    <button type={type} className={classes} disabled={disabled || loading} {...rest}>
      {loading && <span className="btn-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
