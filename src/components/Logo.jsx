/** Crave mark: a chilli curled into a C around a turmeric-yellow plate. */
function Logo({ size = 40 }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="4 3 56 56" aria-hidden="true">
      <path d="M43 13C27 5 7 15 7 35c0 20 24 31 50 14-15 3-32-1-32-15 0-9 8-14 17-10 6 2 8-8 1-11Z" fill="var(--chilli)" />
      <path d="M15 28c2-6 6-10 12-12" fill="none" stroke="#FF8A6B" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M39 12c4-3 10-1 11 4 1 6-3 11-8 10 2-3 0-5-1-7-1-3-3-4-2-7Z" fill="var(--leaf)" />
      <path d="M48 14c1-4 4-6 8-7" fill="none" stroke="var(--leaf)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="42" cy="36" r="6.5" fill="var(--turmeric)" />
    </svg>
  );
}

/** The chilli stands in for the C, so the lockup reads "Crave". */
export function Wordmark({ size = 34 }) {
  return (
    <span className="wordmark" role="img" aria-label="Crave" style={{ fontSize: size }}>
      <Logo size={size * 1.12} />
      <span aria-hidden="true">rave</span>
    </span>
  );
}

export default Logo;
