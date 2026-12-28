/**
 * The green wing of the logo, cropped large as a graphic shape. Decoration
 * only, and at most one to a page: it is there to be recognised, not to be a
 * pattern. The shape and its colours are the logo's own (see Logo).
 */
export const Wing = ({ className }: { className?: string }) => (
  <svg aria-hidden className={className} fill="none" viewBox="5 25.4 22 27">
    <path
      d="M7.07 27.16C6.52 26.36 6.96 25.49 8.07 25.87L24.21 31.71C24.8911 31.9768 25.4607 32.4682 25.8244 33.1029C26.1882 33.7376 26.3242 34.4775 26.21 35.2L24.13 50.71C23.89 52.05 23.23 52.1 22.48 51.09L7.07 27.16Z"
      fill="url(#wing-green)"
    />
    <defs>
      <linearGradient
        gradientUnits="userSpaceOnUse"
        id="wing-green"
        x1="11.74"
        x2="20.69"
        y1="45.13"
        y2="29.62"
      >
        <stop offset="0.1" stopColor="#64BC50" />
        <stop offset="0.48" stopColor="#56AD4F" />
        <stop offset="0.84" stopColor="#2C7F4D" />
        <stop offset="1" stopColor="#0E5F4C" />
      </linearGradient>
    </defs>
  </svg>
);
