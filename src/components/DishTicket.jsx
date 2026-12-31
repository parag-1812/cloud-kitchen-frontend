import { useState } from "react";

const TRANSFORMS = [
  { label: "Make it lighter", instr: "make it a healthier version: less oil, grilled or steamed, no cream" },
  { label: "Make it vegan", instr: "make it fully vegan: no meat, egg, paneer, or dairy" },
  { label: "Add more protein", instr: "make it a high-protein version" },
];

export function VegMark({ nonVeg }) {
  return (
    <span className={`veg-mark ${nonVeg ? "nonveg" : ""}`}>
      <i aria-hidden="true" />
      {nonVeg ? "Non-veg" : "Veg"}
    </span>
  );
}

function specNote(s) {
  if (s.role === "OPTIONAL") return "can be left out";
  if (s.role === "SUBSTITUTABLE" && s.substitute) return `or ${s.substitute}`;
  return "";
}

/** The recipe, printed as a kitchen order ticket for the customer to approve. */
function DishTicket({ dish, isLoading, isPlacing, error, onRefine, onSuggestion, onPlace, onDiscard }) {
  const [quantity, setQuantity] = useState(1);
  const [refineText, setRefineText] = useState("");
  const n = dish.nutrition;
  const busy = isLoading || isPlacing;

  const specs = dish.ingredientSpecs?.length
    ? dish.ingredientSpecs
    : (dish.ingredients || []).map((name) => ({ name }));
  const facts = [
    ["Style", dish.cookingStyle],
    ["Spice", dish.spiceLevel],
    ["Oil", dish.oilLevel],
  ].filter(([, v]) => v);

  function submitRefine(event) {
    event.preventDefault();
    const add = refineText.trim();
    if (!add) return;
    onRefine(`Also, ${add}.`);
  }

  return (
    <div className={`ticket recipe ${isLoading ? "is-busy" : ""}`} aria-busy={isLoading}>
      <header className="recipe-head">
        <VegMark nonVeg={dish.dishType === "NON_VEG"} />
        <h2>{dish.summary || "Your dish"}</h2>
        {dish.confidence > 0 && dish.confidence < 80 ? (
          <p className="note">We&apos;re {dish.confidence}% sure we got this right. Check it before you order.</p>
        ) : null}
      </header>

      <dl className="facts">
        {facts.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>

      {specs.length ? (
        <ul className="ingredients">
          {specs.map((s) => (
            <li key={s.name}>
              <span>{s.name}</span>
              {specNote(s) ? <small>{specNote(s)}</small> : null}
            </li>
          ))}
        </ul>
      ) : null}

      {dish.dietaryTags?.length ? <p className="note">Suits: {dish.dietaryTags.join(", ")}</p> : null}
      {dish.specialInstructions ? <p className="note">Note to kitchen: {dish.specialInstructions}</p> : null}
      {n?.calories != null ? (
        <p className="note">
          About {n.calories} kcal a serving, with {n.proteinGrams ?? 0} g protein, {n.carbsGrams ?? 0} g carbs
          and {n.fatGrams ?? 0} g fat.
        </p>
      ) : null}

      <div className="tear" aria-hidden="true" />

      <div className="chips">
        {TRANSFORMS.map((t) => (
          <button type="button" className="chip" key={t.label} disabled={busy} onClick={() => onRefine(`Now ${t.instr}.`)}>
            {t.label}
          </button>
        ))}
      </div>
      <form className="inline-form" onSubmit={submitRefine}>
        <input
          aria-label="Change something about this dish"
          placeholder="Add mushrooms, less salt…"
          value={refineText}
          onChange={(e) => setRefineText(e.target.value)}
        />
        <button type="submit" className="btn" disabled={busy || !refineText.trim()}>
          {isLoading ? "Changing…" : "Change it"}
        </button>
      </form>

      {error ? <p className="error-text" role="alert">{error}</p> : null}

      <div className="order-bar">
        <div className="stepper" role="group" aria-label="Portions">
          <button type="button" aria-label="Fewer portions" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}>−</button>
          <output aria-live="polite">{quantity}</output>
          <button type="button" aria-label="More portions" onClick={() => setQuantity(quantity + 1)}>+</button>
        </div>
        <button className="btn primary grow" onClick={() => onPlace(quantity)} disabled={busy}>
          {isPlacing ? "Placing order…" : "Place order"}
        </button>
        <button className="btn quiet" onClick={onDiscard} disabled={busy}>Start over</button>
      </div>

      {dish.suggestions?.length ? (
        <div className="suggest">
          <p>Or try</p>
          {dish.suggestions.map((s) => (
            <button type="button" className="text-btn" key={s} onClick={() => onSuggestion(s)}>{s}</button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default DishTicket;
