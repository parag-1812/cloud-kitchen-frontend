import { useState } from "react";
import { getApiErrorMessage } from "../api/ordersApi";
import Plate from "./Plate";

const DEFAULT_LOCATION = { lat: 22.7196, lng: 75.8577 };

/** First-run form for kitchens and suppliers: a name, a place, then they are listed. */
function PartnerOnboarding({ title, blurb, nameLabel, placeholder, submitLabel, plate, askVeg, register, onRegistered }) {
  const [name, setName] = useState("");
  const [vegetarianOnly, setVegetarianOnly] = useState(false);
  const [location, setLocation] = useState(null);
  const [locationNote, setLocationNote] = useState("Optional. Without it we use the city centre.");
  const [locating, setLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  function locate() {
    const fail = () => {
      setLocating(false);
      setLocationNote("We couldn't get your location, so we'll use the city centre.");
    };
    if (!navigator.geolocation) return fail();
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation({ lat: coords.latitude, lng: coords.longitude });
        setLocationNote("Using your current location.");
        setLocating(false);
      },
      fail,
      { timeout: 5000 }
    );
  }

  async function submit(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Enter a name first.");
      return;
    }
    const loc = location || DEFAULT_LOCATION;
    setIsSaving(true);
    setError("");
    try {
      const body = { name: name.trim(), latitude: loc.lat, longitude: loc.lng };
      onRegistered(await register(askVeg ? { ...body, vegetarianOnly } : body));
    } catch (err) {
      setError(getApiErrorMessage(err));
      setIsSaving(false);
    }
  }

  return (
    <section className="hero">
      <div className="hero-inner">
        <form className="hero-main onboard" onSubmit={submit}>
          <h1>{title}</h1>
          <p className="lede">{blurb}</p>
          <div className="field">
            <label htmlFor="partner-name">{nameLabel}</label>
            <input id="partner-name" placeholder={placeholder} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {askVeg ? (
            <label className="check">
              <input type="checkbox" checked={vegetarianOnly} onChange={(e) => setVegetarianOnly(e.target.checked)} />
              We only cook vegetarian food
            </label>
          ) : null}
          <div className="locate">
            <button type="button" className="btn" onClick={locate} disabled={locating}>
              {locating ? "Finding you…" : "Use my location"}
            </button>
            <span className="note" aria-live="polite">{locationNote}</span>
          </div>
          {error ? <p className="error-text" role="alert">{error}</p> : null}
          <button type="submit" className="btn primary" disabled={isSaving}>
            {isSaving ? "Setting up…" : submitLabel}
          </button>
        </form>
        <div className="hero-plate"><Plate text={plate} /></div>
      </div>
    </section>
  );
}

export default PartnerOnboarding;
