// Iconos SVG sencillos (trazo), para no depender de emojis.
const Svg = ({ children, className = 'size-5', ...p }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...p}
  >
    {children}
  </svg>
)

export const Cart = (p) => (
  <Svg {...p}>
    <circle cx="9" cy="20" r="1.5" />
    <circle cx="18" cy="20" r="1.5" />
    <path d="M2 3h3l2.5 12h11l2-8H6.2" />
  </Svg>
)
export const Coin = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5v1.5M12 16v1.5" />
  </Svg>
)
export const Moon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="9" cy="9" r="1.6" />
    <circle cx="15" cy="14" r="2.2" />
    <circle cx="9.5" cy="15.5" r="1" />
  </Svg>
)
export const Target = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1" />
  </Svg>
)
export const Close = (p) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
)
export const Drop = (p) => (
  <Svg {...p}>
    <path d="M12 3v12M7 10l5 5 5-5M5 20h14" />
  </Svg>
)

// Iconos de cada mejora
export const UpgradeIcon = {
  size: (p) => (
    <Svg {...p}>
      <rect x="3" y="7" width="18" height="10" rx="3" />
      <path d="M7 7v10M17 7v10" />
    </Svg>
  ),
  power: (p) => (
    <Svg {...p}>
      <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
    </Svg>
  ),
  cap: (p) => (
    <Svg {...p}>
      <rect x="6" y="5" width="12" height="16" rx="3" />
      <path d="M10 2h4v3h-4zM10 10v7" />
    </Svg>
  ),
  value: (p) => (
    <Svg {...p}>
      <path d="M6 3h12l3 6-9 12L3 9z" />
      <path d="M3 9h18M9 3l3 18 3-18" />
    </Svg>
  ),
  regen: (p) => (
    <Svg {...p}>
      <path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7" />
    </Svg>
  ),
  robot: (p) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3" />
      <path d="M17 9.5v5" />
    </Svg>
  ),
  drain: (p) => (
    <Svg {...p}>
      <path d="M4 4h16l-6 8v6l-4 2v-8z" />
    </Svg>
  ),
  auto: (p) => (
    <Svg {...p}>
      <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
      <path d="M21 3v5h-5" />
    </Svg>
  ),
}
