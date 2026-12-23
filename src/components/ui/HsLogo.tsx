export function HsLogo({
  className = "h-8 w-8",
}: {
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1000 1000"
      className={className}
      role="img"
      aria-label="HS AI Solutions"
    >
      <rect width="1000" height="1000" rx="225" fill="#0b0b0d" />
      <g fill="none" stroke="#c8a96a" strokeWidth="6.5" strokeLinecap="butt">
        <path d="M181.1 719.2 A387 387 0 0 1 722.0 183.0" />
        <path d="M818.9 280.8 A387 387 0 0 1 278.0 817.0" />
      </g>
      <circle cx="765" cy="235" r="15" fill="#c8a96a" />
      <circle cx="235" cy="765" r="15" fill="#c8a96a" />
      <polygon points="500,234 523,271.5 500,309 477,271.5" fill="#c8a96a" />
      <polygon points="242,242 302,277 302,723 242,758" fill="#c8a96a" />
      <polygon points="758,242 698,277 698,723 758,758" fill="#c8a96a" />
      <rect x="242" y="481" width="516" height="38" fill="#c8a96a" />
      <path
        d="M604 362 H449 A69 69 0 0 0 449 500 H551 A69 69 0 0 1 551 638 H396"
        fill="none"
        stroke="#c8a96a"
        strokeWidth="38"
        strokeLinecap="butt"
      />
    </svg>
  );
}
