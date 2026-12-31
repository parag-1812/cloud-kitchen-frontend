import { SPICE_LEVELS } from "../utils/plate";

/** Pick a spice level. It edits the sentence, and the chillies land on the plate. */
function SpiceDial({ value, onChange }) {
  return (
    <fieldset className="spice">
      <legend>How spicy?</legend>
      <div className="spice-steps">
        {SPICE_LEVELS.map((label, i) => (
          <label key={label} className={value != null && i <= value && value > 0 && i > 0 ? "lit" : ""}>
            <input type="radio" name="spice" checked={value === i} onChange={() => onChange(i)} />
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {i === 0 ? (
                <circle cx="12" cy="12" r="7" className="spice-none" />
              ) : (
                <path d="M19 6c-3-4-8-1-9 4-1 5-4 8-8 9 9 3 17-2 18-10 0-1 0-2-1-3Zm0 0c0-2 1-3 3-4" />
              )}
            </svg>
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default SpiceDial;
