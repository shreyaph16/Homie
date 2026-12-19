import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...rest }: P) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    style: { flexShrink: 0 },
    ...rest,
  };
}

export const House = (p: P) => (<svg {...base(p)}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /><path d="M10 20v-5h4v5" /></svg>);
export const Back = (p: P) => (<svg {...base(p)}><path d="M15 6l-6 6 6 6" /></svg>);
export const Arrow = (p: P) => (<svg {...base(p)}><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>);
export const Chevron = (p: P) => (<svg {...base(p)}><path d="M9 6l6 6-6 6" /></svg>);
export const Pencil = (p: P) => (<svg {...base(p)}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>);
export const Copy = (p: P) => (<svg {...base(p)}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>);
export const Share = (p: P) => (<svg {...base(p)}><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" /></svg>);
export const Clock = (p: P) => (<svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l4 2.5" /></svg>);
export const Board = (p: P) => (<svg {...base(p)}><rect x="3" y="4" width="18" height="15" rx="2" /><path d="M7 9h5M7 13h8" /></svg>);
export const Kettle = (p: P) => (<svg {...base(p)}><path d="M6 10h12l-1 9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" /><path d="M18 12h1.5a2 2 0 0 1 0 4H17.5" /><path d="M9 3c0 2 2 2 2 4M13 3c0 2 2 2 2 4" /></svg>);
export const Jar = (p: P) => (<svg {...base(p)}><rect x="7" y="2.5" width="10" height="3" rx="1" /><path d="M8 5.5v2C5.5 9 5 10.5 5 13v6a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 19v-6c0-2.5-.5-4-3-5.5v-2" /></svg>);
export const Lantern = (p: P) => (<svg {...base(p)}><path d="M12 2v3" /><rect x="7" y="5" width="10" height="3" rx="1" /><path d="M8 8h8l1 9a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z" /></svg>);
export const Plus = (p: P) => (<svg {...base(p)}><path d="M12 5v14M5 12h14" /></svg>);
export const Check = (p: P) => (<svg {...base(p)}><path d="M5 12l5 5 9-10" /></svg>);
export const Pin = (p: P) => (<svg {...base(p)}><path d="M12 17v5" /><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z" /></svg>);
export const Upload = (p: P) => (<svg {...base(p)}><path d="M12 16V4" /><path d="M7 9l5-5 5 5" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>);
export const Camera = (p: P) => (<svg {...base(p)}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>);
export const Bulb = (p: P) => (<svg {...base(p)}><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z" /></svg>);
export const Sparkle = (p: P) => (<svg {...base(p)}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" /></svg>);
