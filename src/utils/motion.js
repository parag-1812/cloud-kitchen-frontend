import { flushSync } from "react-dom";

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function run(update) {
  if (!document.startViewTransition || prefersReducedMotion()) {
    update();
    return;
  }
  const t = document.startViewTransition(update);
  // A skipped transition (hidden tab, rapid clicks) still applies the update.
  t.ready.catch(() => {});
  t.finished.catch(() => {});
}

/** Apply a state change as a View Transition, so moved elements glide. */
export function withTransition(update) {
  run(() => flushSync(update));
}

/** Change route as a View Transition. The router commits asynchronously, so wait for it. */
export function navigateWithTransition(navigate, to) {
  run(() => {
    navigate(to);
    window.scrollTo(0, 0);
    return new Promise((resolve) => setTimeout(resolve, 60));
  });
}
