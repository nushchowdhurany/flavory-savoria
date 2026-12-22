interface OrnamentDividerProps {
  color?: 'gold' | 'burgundy';
  align?: 'left' | 'center';
  className?: string;
}

export function OrnamentDivider({ color = 'burgundy', align = 'center', className = '' }: OrnamentDividerProps) {
  const stroke = color === 'gold' ? '#C69A55' : '#8E1A38';
  return (
    <div
      className={`flex items-center ${align === 'center' ? 'justify-center' : 'justify-start'} ${className}`}
      aria-hidden="true"
    >
      <svg width="132" height="16" viewBox="0 0 132 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 8H48" stroke={stroke} strokeWidth="1" strokeOpacity="0.7" />
        <path
          d="M52 8C55 3 60 3 63 8C65 11 67 11 69 8C72 3 77 3 80 8"
          stroke={stroke}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle cx="66" cy="8" r="2" fill="#C69A55" />
        <path d="M84 8H130" stroke={stroke} strokeWidth="1" strokeOpacity="0.7" />
      </svg>
    </div>
  );
}
