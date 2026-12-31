import { withTransition } from "../utils/motion";

/** Page title, its key figures, and tabs whose marker slides between views. */
function PageHead({ title, note, figures, tabs, tab, onTab, action }) {
  return (
    <header className="page-head">
      <div className="wrap wide">
        <div className="section-head">
          <div>
            <h1>{title}</h1>
            {note ? <p className="note">{note}</p> : null}
          </div>
          {action}
        </div>
        {figures?.length ? (
          <dl className="figures">
            {figures.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        ) : null}
        <nav className="tabs" aria-label="Sections">
          {tabs.map(([key, label]) => (
            <button key={key} aria-current={tab === key ? "page" : undefined} onClick={() => withTransition(() => onTab(key))}>
              {label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

export default PageHead;
