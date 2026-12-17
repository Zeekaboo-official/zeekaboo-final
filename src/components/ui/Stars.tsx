// Star rating (0–5, rounded to whole stars; the exact average is in the label and usually shown next to it).
// Only used for real ratings from published reviews.
export function Stars({ value, size = 15, label }: { value: number; size?: number; label?: string }) {
  const v = Math.round(value);
  return (
    <span className="stars" role="img" aria-label={label || `${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={i <= v ? "on" : "off"}>
          <path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}
