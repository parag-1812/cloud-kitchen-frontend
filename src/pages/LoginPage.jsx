import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { login, signup } from "../api/authApi";
import { Wordmark } from "../components/Logo";
import Plate from "../components/Plate";
import { navigateWithTransition, prefersReducedMotion, withTransition } from "../utils/motion";

// The admin demo exists only on a local backend, never on the live site.
const DEMO_USERS = import.meta.env.DEV ? ["customer", "kitchen", "admin"] : ["customer", "kitchen"];

const ROLES = [
  { value: "USER", label: "Order food" },
  { value: "KITCHEN", label: "Run a kitchen" },
  { value: "SUPPLIER", label: "Supply ingredients" },
];

const HOME = { USER: "/", KITCHEN: "/kitchen", SUPPLIER: "/supplier", ADMIN: "/admin" };

const DISHES = [
  "Paneer in palak gravy with extra garlic and cream",
  "Egg biryani with onion, mint and cashew, medium spicy",
  "Hakka noodles with chicken, capsicum and carrot, spicy",
  "Fish in tomato curry with coriander and lemon, hot",
];

/** Types dishes one after another, so the plate beside it keeps cooking. */
function useTypedDishes() {
  const [still] = useState(prefersReducedMotion);
  const [{ dish, length }, setAt] = useState({ dish: 0, length: still ? DISHES[0].length : 0 });

  useEffect(() => {
    if (still) return undefined;
    const full = length >= DISHES[dish].length;
    const id = setTimeout(
      () => setAt(full ? { dish: (dish + 1) % DISHES.length, length: 0 } : { dish, length: length + 1 }),
      full ? 3200 : 48
    );
    return () => clearTimeout(id);
  }, [dish, length, still]);

  return DISHES[dish].slice(0, length);
}

function Showcase() {
  const typed = useTypedDishes();
  return (
    <div className="login-show" aria-hidden="true">
      <div className="hero-plate"><Plate text={typed} /></div>
      <p className="login-typed">{typed}<i /></p>
    </div>
  );
}

function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("USER");
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      if (isSignup) {
        await signup(username, password, role);
      }
      const data = await login(username, password);
      localStorage.setItem("token", data.token);

      const payload = JSON.parse(atob(data.token.split(".")[1]));
      localStorage.setItem("role", payload.role);

      navigateWithTransition(navigate, HOME[payload.role] || "/");
    } catch (err) {
      setError(
        !err.response
          ? "Can't reach Crave right now. Check your connection and try again."
          : isSignup
          ? "That username may already be taken. Try another one."
          : "That username and password don't match. Try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function fillDemo(name) {
    setUsername(name);
    setPassword("password123");
    setError("");
  }

  return (
    <div className="login">
      <Showcase />
      <main className="login-side">
        <form onSubmit={handleLogin}>
          <Wordmark size={54} />
          <h1>{isSignup ? "Make an account" : "Hungry? Sign in"}</h1>

          {isSignup ? (
            <fieldset className="roles">
              <legend>I want to</legend>
              {ROLES.map((r) => (
                <label key={r.value}>
                  <input type="radio" name="role" checked={role === r.value} onChange={() => setRole(r.value)} />
                  {r.label}
                </label>
              ))}
            </fieldset>
          ) : null}

          <div className="field">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error ? <p className="error-text" role="alert">{error}</p> : null}

          <button type="submit" className="btn primary big" disabled={isLoading}>
            {isSignup
              ? isLoading ? "Making your account…" : "Make account"
              : isLoading ? "Signing in…" : "Sign in"}
          </button>

          <p className="login-switch">
            {isSignup ? "Already have an account?" : "New to Crave?"}{" "}
            <button
              type="button"
              className="text-btn"
              onClick={() => withTransition(() => { setIsSignup(!isSignup); setError(""); })}
            >
              {isSignup ? "Sign in" : "Make an account"}
            </button>
          </p>

          <div className="chips demo">
            <span className="chips-label">Demo accounts</span>
            {DEMO_USERS.map((name) => (
              <button type="button" key={name} className="chip" onClick={() => fillDemo(name)}>
                {name}
              </button>
            ))}
          </div>
        </form>
      </main>
    </div>
  );
}

export default LoginPage;
