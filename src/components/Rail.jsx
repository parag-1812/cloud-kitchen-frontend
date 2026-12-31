/** Order tickets hanging from a kitchen rail, one stretch of rail per stage. */
function Rail({ columns, renderTicket, busyId }) {
  return (
    <div className="rail" style={{ "--cols": columns.length }}>
      {columns.map((col) => (
        <section key={col.title} className="rail-col">
          <h3>{col.title} <span>{col.items.length}</span></h3>
          <ul>
            {col.items.map(({ id, action, onAction, ...item }) => (
              <li className="ticket hung" key={id} style={{ viewTransitionName: `ticket-${id}` }}>
                {renderTicket(item)}
                {action ? (
                  <button className="btn primary" onClick={onAction} disabled={busyId === id}>
                    {busyId === id ? "Moving…" : action}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          {col.items.length === 0 ? <p className="rail-empty">{col.empty}</p> : null}
        </section>
      ))}
    </div>
  );
}

export default Rail;
