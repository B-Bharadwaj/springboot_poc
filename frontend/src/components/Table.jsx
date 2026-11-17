// Styled table. With cards, each row becomes a card on phones.
export default function Table({ cards, children, ...rest }) {
  return (
    <div className={cards ? 'table-wrap table-wrap-cards' : 'table-wrap'}>
      <table className="table" {...rest}>{children}</table>
    </div>
  );
}
