// Ícones em SVG inline (sem biblioteca), herdando a cor do texto.

type Props = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

export const IconeMais = ({ className = "size-5" }: Props) => (
  <svg {...base} className={className}><path d="M12 5v14M5 12h14" /></svg>
);

export const IconeMenos = ({ className = "size-5" }: Props) => (
  <svg {...base} className={className}><path d="M5 12h14" /></svg>
);

export const IconeLixeira = ({ className = "size-5" }: Props) => (
  <svg {...base} className={className}>
    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
  </svg>
);

export const IconeFechar = ({ className = "size-5" }: Props) => (
  <svg {...base} className={className}><path d="M18 6 6 18M6 6l12 12" /></svg>
);

export const IconeBusca = ({ className = "size-5" }: Props) => (
  <svg {...base} className={className}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);

export const IconeSacola = ({ className = "size-5" }: Props) => (
  <svg {...base} className={className}>
    <path d="M6 7h12l1 13H5L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" />
  </svg>
);
