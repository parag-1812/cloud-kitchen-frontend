import { useEffect, useRef, useState } from "react";
import { getAiErrorMessage, parseDish } from "../api/aiApi";
import { createCustomOrder, getApiErrorMessage } from "../api/ordersApi";
import { distance, rupees } from "../utils/format";
import { prefersReducedMotion, withTransition } from "../utils/motion";
import { dishToText, readSpice, writeSpice } from "../utils/plate";
import DishTicket from "./DishTicket";
import Plate from "./Plate";
import SpiceDial from "./SpiceDial";

const EXAMPLES = [
  { name: "Chicken in tomato gravy", text: "Boneless chicken in tomato gravy, medium spicy, extra garlic, less oil" },
  { name: "Homestyle paneer", text: "Spicy paneer with extra coriander, homemade style" },
  { name: "Jain hakka noodles", text: "Jain veg hakka noodles with capsicum and carrot, no onion no garlic, dry" },
];

// Fallback delivery location (city centre) used if the browser denies geolocation,
// so nearest-kitchen routing still works in the demo.
const DEFAULT_LOCATION = { lat: 22.7196, lng: 75.8577 };

function Placed({ order, onAgain }) {
  const missing = order.missingItems || [];
  return (
    <div className="placed" role="status">
      <h1>Order {order.orderId} is in</h1>
      <p className="lede">
        {order.kitchenName || `Kitchen ${order.kitchenId}`} is making it
        {order.distanceKm != null ? `, ${distance(order.distanceKm)} from you` : ""}.
      </p>
      <dl className="figures">
        <div><dt>Total</dt><dd>{rupees(order.totalPrice)}</dd></div>
        <div><dt>Ready in about</dt><dd>{order.totalPrepTime} min</dd></div>
      </dl>
      {typeof order.matchScore === "number" ? (
        <p className="note">
          {order.matchScore >= 100
            ? "The kitchen has every ingredient in stock."
            : missing.length
            ? `The kitchen still needs to get: ${missing.join(", ")}.`
            : `The kitchen has ${order.matchScore}% of the ingredients in stock.`}
        </p>
      ) : null}
      {order.substitutions?.length ? <p className="note">Swapped: {order.substitutions.join(", ")}.</p> : null}
      <button className="btn primary" onClick={onAgain}>Order another dish</button>
    </div>
  );
}

function AiDishBuilder({ onOrderCreated }) {
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [dish, setDish] = useState(null);
  const [isPlacing, setIsPlacing] = useState(false);
  const [placed, setPlaced] = useState(null);
  const [placedText, setPlacedText] = useState("");
  const [location, setLocation] = useState(null);
  const [builtText, setBuiltText] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceConfidence, setVoiceConfidence] = useState(null);
  const typing = useRef(null);

  const stopTyping = () => clearInterval(typing.current);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => setLocation(null),
        { timeout: 5000 }
      );
    }
    return () => clearInterval(typing.current);
  }, []);

  function edit(value) {
    stopTyping();
    setText(value);
  }

  /** Write an example out letter by letter, so the plate fills as it goes. */
  function typeOut(example) {
    stopTyping();
    setError("");
    if (prefersReducedMotion()) {
      setText(example);
      return;
    }
    let i = 0;
    typing.current = setInterval(() => {
      i += 1;
      setText(example.slice(0, i));
      if (i >= example.length) stopTyping();
    }, 20);
  }

  async function buildFromText(sourceText) {
    stopTyping();
    const t = (sourceText || "").trim();
    if (!t) {
      setError("Describe the dish you want first.");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      const result = await parseDish(t);
      withTransition(() => {
        setDish(result);
        setBuiltText(t);
        setText(t);
        setIsLoading(false);
      });
    } catch (err) {
      setError(getAiErrorMessage(err));
      setIsLoading(false);
    }
  }

  // Voice → text using the browser's free Web Speech API.
  function startVoice() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice input isn't supported in this browser — try Chrome or Edge.");
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setError("");
    setVoiceConfidence(null);
    setListening(true);
    rec.onresult = (e) => {
      const res = e.results[0][0];
      const heard = res.transcript;
      stopTyping();
      setText((prev) => (prev ? `${prev} ${heard}` : heard));
      setVoiceConfidence(res.confidence ? Math.round(res.confidence * 100) : null);
    };
    rec.onerror = (e) => {
      setListening(false);
      const msgs = {
        "not-allowed": "Microphone access is blocked — allow it in your browser's address bar and try again.",
        "service-not-allowed": "Microphone access is blocked — allow it in your browser settings and try again.",
        "no-speech": "Didn't catch anything — tap Speak and say your dish.",
        "audio-capture": "No microphone found — plug one in or type your dish instead.",
        "network": "Voice needs an internet connection — check your network and try again.",
      };
      setError(msgs[e.error] || "Voice input didn't work — you can type your dish instead.");
    };
    rec.onend = () => setListening(false);
    try {
      rec.start();
    } catch {
      setListening(false);
      setError("Voice input didn't start — you can type your dish instead.");
    }
  }

  async function handlePlaceOrder(quantity) {
    setError("");
    setIsPlacing(true);
    try {
      const loc = location || DEFAULT_LOCATION;
      const result = await createCustomOrder({
        ...dish,
        quantity,
        customerLat: loc.lat,
        customerLng: loc.lng,
      });
      withTransition(() => {
        setPlacedText(dishToText(dish));
        setPlaced(result);
        setDish(null);
        setText("");
      });
      if (onOrderCreated) onOrderCreated();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setIsPlacing(false);
    }
  }

  function backToForm(nextText = text) {
    withTransition(() => {
      setDish(null);
      setError("");
      setText(nextText);
    });
  }

  const plateText = placed ? placedText : dish ? dishToText(dish) : text;

  return (
    <section className="hero">
      <div className="hero-inner">
        <div className="hero-main">
          {placed ? (
            <Placed order={placed} onAgain={() => withTransition(() => setPlaced(null))} />
          ) : dish ? (
            <DishTicket
              key={builtText}
              dish={dish}
              isLoading={isLoading}
              isPlacing={isPlacing}
              error={error}
              onRefine={(change) => buildFromText(`${builtText.replace(/\.?$/, ".")} ${change}`)}
              onSuggestion={backToForm}
              onPlace={handlePlaceOrder}
              onDiscard={() => backToForm()}
            />
          ) : (
            <form className="ask" onSubmit={(e) => { e.preventDefault(); buildFromText(text); }}>
              <h1>Order a dish that isn&apos;t on any menu</h1>
              <p className="lede">
                Describe it in your own words. We write the recipe, and the nearest kitchen cooks it.
              </p>
              <div className={`ask-box ${listening ? "listening" : ""}`}>
                <textarea
                  id="dish-text"
                  aria-label="Describe your dish"
                  rows={3}
                  value={text}
                  placeholder="Paneer in palak gravy, lots of garlic, not too oily…"
                  onChange={(event) => edit(event.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      if (!isLoading) buildFromText(text);
                    }
                  }}
                />
                <div className="ask-actions">
                  <button type="button" className="btn quiet" onClick={startVoice} disabled={listening}>
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
                      <path d="M5 11c0 9 14 9 14 0M12 18v3" />
                    </svg>
                    {listening ? "Listening…" : "Speak"}
                  </button>
                  <button type="submit" className="btn primary" disabled={isLoading}>
                    {isLoading ? "Writing the recipe…" : "Write the recipe"}
                  </button>
                </div>
              </div>

              {voiceConfidence != null && voiceConfidence < 60 ? (
                <p className="note">That was hard to hear. Check the text before you continue.</p>
              ) : null}
              {error ? <p className="error-text" role="alert">{error}</p> : null}

              <SpiceDial value={readSpice(text)} onChange={(level) => edit(writeSpice(text, level))} />

              <div className="chips">
                <span className="chips-label">Try</span>
                {EXAMPLES.map((x) => (
                  <button type="button" key={x.name} className="chip" onClick={() => typeOut(x.text)}>{x.name}</button>
                ))}
              </div>
            </form>
          )}
        </div>

        <div className="hero-plate">
          <Plate text={plateText} lid={Boolean(placed)} tossing={isLoading} />
        </div>
      </div>
    </section>
  );
}

export default AiDishBuilder;
