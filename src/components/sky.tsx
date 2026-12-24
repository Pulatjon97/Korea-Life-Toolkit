const STAR_COUNT = 90;

/** The same sky every time, so the server and the browser draw the same stars. */
const STARS = Array.from({ length: STAR_COUNT }, (_, index) => {
  const spread = (step: number) => (index * step + 0.37) % 1;
  return {
    x: spread(0.7548776662) * 100,
    y: spread(0.5698402909) * 100,
    radius: 0.6 + spread(0.6180339887) * 0.8,
    light: (index % 5 === 0 ? 0.5 : 0.2) + spread(0.4142135624) * 0.35,
    twinkles: index % 5 === 0,
  };
});

/** What lies behind the page. The movement is in globals.css and starts with `toggleTheme`. */
export function Sky() {
  return (
    <div aria-hidden className="sky own-colors">
      <svg className="stars">
        {STARS.map(({ x, y, radius, light, twinkles }, index) => (
          <circle
            key={index}
            cx={`${x.toFixed(2)}%`}
            cy={`${y.toFixed(2)}%`}
            r={(twinkles ? radius + 0.4 : radius).toFixed(2)}
            fill="#e8ebff"
            opacity={light.toFixed(2)}
            // Fewer on a phone, where text fills more of the screen.
            className={twinkles ? "twinkle" : index % 5 === 1 ? undefined : "max-sm:hidden"}
            style={twinkles ? { animationDelay: `-${(index % 7) * 1.3}s` } : undefined}
          />
        ))}
      </svg>
      <div className="dawn" />
      <div className="dusk" />
      <div className="sun">
        <svg viewBox="0 0 100 100" className="overflow-visible">
          <circle cx="50" cy="50" r="52" fill="#ffc72c" opacity="0.18" />
          <circle cx="50" cy="50" r="27" fill="#ffb700" />
          <path
            className="sun-rays"
            d="M50 14V5M50 95v-9M14 50H5M95 50h-9M24.5 24.5l-6.3-6.3M81.8 81.8l-6.3-6.3M24.5 75.5l-6.3 6.3M81.8 18.2l-6.3 6.3"
            stroke="#ffb700"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="moon">
        <svg viewBox="0 0 24 24" className="overflow-visible">
          <circle cx="11" cy="13" r="13" fill="#ffe95c" opacity="0.1" />
          <path d="M20.5 14.6A9 9 0 1 1 9.4 3.5a7.2 7.2 0 0 0 11.1 11.1Z" fill="#ffe95c" />
        </svg>
      </div>
    </div>
  );
}
