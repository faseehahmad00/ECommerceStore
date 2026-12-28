type ReviewStarsProps = {
  rating: number
  label: string
  size?: "sm" | "md"
}

/** Static star row; the accessible name carries the numeric rating. */
export default function ReviewStars({ rating, label, size = "sm" }: ReviewStarsProps) {
  const rounded = Math.round(rating * 2) / 2
  const dim = size === "sm" ? "h-4 w-4" : "h-5 w-5"
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = rounded >= n ? 1 : rounded >= n - 0.5 ? 0.5 : 0
        return (
          <svg key={n} viewBox="0 0 20 20" className={dim} aria-hidden="true">
            <defs>
              <linearGradient id={`star-${n}-${fill}`}>
                <stop offset={`${fill * 100}%`} stopColor="#d97706" />
                <stop offset={`${fill * 100}%`} stopColor="#e5e7eb" />
              </linearGradient>
            </defs>
            <path
              fill={`url(#star-${n}-${fill})`}
              d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z"
            />
          </svg>
        )
      })}
    </span>
  )
}
