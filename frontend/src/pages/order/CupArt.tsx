// Flat product illustrations for the customer ordering flow.
// Inline SVG keeps the menu working offline and avoids external image links.

export type CupVariant = 'hot' | 'iced' | 'matcha' | 'pastry' | 'water'

export function CupArt({ variant = 'hot' }: { variant?: CupVariant }) {
  if (variant === 'iced') {
    return (
      <svg viewBox="0 0 120 140" aria-hidden="true">
        <ellipse cx="60" cy="128" rx="34" ry="6" fill="rgba(43,26,16,0.16)" />
        <rect x="48" y="9" width="6" height="44" rx="3" fill="#D9B08A" transform="rotate(10 51 31)" />
        <path d="M37 40 h46 l-6 78 a10 10 0 0 1 -10 9 h-14 a10 10 0 0 1 -10 -9 z" fill="#F7F0E2" />
        <path d="M40 54 h40 l-5 63 a8 8 0 0 1 -8 7 h-14 a8 8 0 0 1 -8 -7 z" fill="#C08B60" />
        <path d="M40 78 h40 l-2.6 39 a8 8 0 0 1 -8 7 h-18.8 a8 8 0 0 1 -8 -7 z" fill="#8F5E3B" />
        <rect x="44" y="58" width="15" height="15" rx="4" fill="rgba(255,255,255,0.4)" transform="rotate(-12 51 65)" />
        <rect x="62" y="68" width="15" height="15" rx="4" fill="rgba(255,255,255,0.32)" transform="rotate(14 69 75)" />
        <rect x="30" y="33" width="60" height="11" rx="5.5" fill="#FFFFFF" />
        <ellipse cx="60" cy="34" rx="30" ry="6" fill="#EADCC8" />
        <rect x="34" y="44" width="52" height="5" rx="2.5" fill="rgba(255,255,255,0.55)" />
      </svg>
    )
  }

  if (variant === 'matcha') {
    return (
      <svg viewBox="0 0 120 140" aria-hidden="true">
        <ellipse cx="60" cy="128" rx="34" ry="6" fill="rgba(43,26,16,0.16)" />
        <rect x="48" y="9" width="6" height="46" rx="3" fill="#D9B08A" transform="rotate(10 51 31)" />
        <path d="M37 40 h46 l-6 78 a10 10 0 0 1 -10 9 h-14 a10 10 0 0 1 -10 -9 z" fill="#F7F0E2" />
        <path d="M40 54 h40 l-5 63 a8 8 0 0 1 -8 7 h-14 a8 8 0 0 1 -8 -7 z" fill="#9CC48A" />
        <path d="M40 82 h40 l-2.1 35 a8 8 0 0 1 -8 7 h-19.8 a8 8 0 0 1 -8 -7 z" fill="#6F9A5F" />
        <rect x="45" y="58" width="15" height="15" rx="4" fill="rgba(255,255,255,0.42)" transform="rotate(-12 52 65)" />
        <rect x="63" y="70" width="14" height="14" rx="4" fill="rgba(255,255,255,0.3)" transform="rotate(14 70 77)" />
        <rect x="30" y="33" width="60" height="11" rx="5.5" fill="#FFFFFF" />
        <ellipse cx="60" cy="34" rx="30" ry="6" fill="#EADCC8" />
        <path d="M84 18 c8 2 12 8 11 16 c-8 0 -14 -5 -11 -16 z" fill="#0F4429" />
      </svg>
    )
  }

  if (variant === 'pastry') {
    return (
      <svg viewBox="0 0 120 140" aria-hidden="true">
        <ellipse cx="60" cy="118" rx="42" ry="8" fill="rgba(43,26,16,0.16)" />
        <path d="M36 94 C20 92 11 83 13 70 C15 59 28 57 41 66 C38 75 36 84 36 94 Z" fill="#C08B60" />
        <path d="M84 94 C100 92 109 83 107 70 C105 59 92 57 79 66 C82 75 84 84 84 94 Z" fill="#C08B60" />
        <path d="M36 96 C36 68 47 50 60 50 C73 50 84 68 84 96 C84 106 74 112 60 112 C46 112 36 106 36 96 Z" fill="#EDD4B5" />
        <path d="M60 52 C54 62 51 78 51 96 M60 52 C66 62 69 78 69 96" stroke="#A9744C" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M41 80 C47 73 53 72 57 76 M79 80 C73 73 67 72 63 76" stroke="#F7F0E2" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M22 73 C24 67 30 66 36 70 M98 73 C96 67 90 66 84 70" stroke="#F7F0E2" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
    )
  }

  if (variant === 'water') {
    return (
      <svg viewBox="0 0 120 140" aria-hidden="true">
        <ellipse cx="60" cy="130" rx="28" ry="5" fill="rgba(43,26,16,0.16)" />
        <rect x="50" y="10" width="20" height="14" rx="4" fill="#B67D52" />
        <rect x="53" y="22" width="14" height="10" fill="#DCE9F2" />
        <path d="M44 32 h32 a10 10 0 0 1 10 10 v72 a10 10 0 0 1 -10 10 h-32 a10 10 0 0 1 -10 -10 v-72 a10 10 0 0 1 10 -10 z" fill="#E6EEF0" />
        <rect x="40" y="66" width="40" height="26" fill="#0F4429" />
        <rect x="40" y="74" width="40" height="4" fill="#D9B08A" />
        <path d="M46 40 h10 v88 h-10 z" fill="rgba(255,255,255,0.45)" />
      </svg>
    )
  }

  // hot coffee
  return (
    <svg viewBox="0 0 120 140" aria-hidden="true">
      <ellipse cx="60" cy="124" rx="42" ry="8" fill="rgba(43,26,16,0.16)" />
      <ellipse cx="60" cy="118" rx="42" ry="9" fill="#EADCC8" />
      <ellipse cx="60" cy="116" rx="29" ry="5.5" fill="#D2BBA0" />
      <path d="M88 74 h4 a13 13 0 0 1 0 26 h-8" fill="none" stroke="#FAF5EC" strokeWidth="8" strokeLinecap="round" />
      <path d="M30 60 h60 l-6 42 a14 14 0 0 1 -14 12 h-20 a14 14 0 0 1 -14 -12 z" fill="#FFFFFF" />
      <ellipse cx="60" cy="60" rx="30" ry="8" fill="#EADCC8" />
      <ellipse cx="60" cy="60" rx="25" ry="6" fill="#6B4226" />
      <path d="M48 60 c4 -3 18 -3 22 0" stroke="#8F5A36" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M45 42 c-4 -6 4 -9 0 -16 M60 40 c-4 -6 4 -9 0 -16 M75 42 c-4 -6 4 -9 0 -16" stroke="#B9A58F" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export type CatKind = 'hot' | 'iced' | 'non' | 'pastry' | 'other'

export function CatIcon({ kind }: { kind: CatKind }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  if (kind === 'hot') {
    return (
      <svg {...common}>
        <path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 5c-.7 1 .7 1.5 0 2.5M12 5c-.7 1 .7 1.5 0 2.5" />
      </svg>
    )
  }
  if (kind === 'iced') {
    return (
      <svg {...common}>
        <path d="M6 7h12l-1.4 12a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8L6 7zM12 7V3M8.5 12h7" />
      </svg>
    )
  }
  if (kind === 'non') {
    return (
      <svg {...common}>
        <path d="M5 19c0-8 5-13 14-14 1 9-4 14-12 14M5 19c3-4 6-6 10-8" />
      </svg>
    )
  }
  if (kind === 'pastry') {
    return (
      <svg {...common}>
        <path d="M4 15c-1.6-3 .4-6 3-6.6 1-3 4.4-4.4 7-2.6 2.6-1.8 6-.4 7 2.6 2.6.6 4.6 3.6 3 6.6-2.2 2.4-4.6 3.4-6.2 2.6-1.6 1.8-4 1.8-5.6 0-1.6.8-4-.2-6.2-2.6zM12 6.4V18" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M12 3l2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8L6.7 19.5l1-6L3.4 9.3l6-.9L12 3z" />
    </svg>
  )
}
