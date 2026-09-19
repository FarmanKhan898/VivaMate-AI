function IconBase({ children, size = 18, stroke = "currentColor", className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={stroke}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export function LogoMark({ size = 26, className = "" }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <defs>
        <linearGradient id="vivamate-logo" x1="0%" x2="100%" y1="0%" y2="100%">
          <stop offset="0%" stopColor="#8b82ff" />
          <stop offset="100%" stopColor="#5f5ce6" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="52" height="52" rx="16" fill="url(#vivamate-logo)" />
      <path d="M20 20h10.5c6.7 0 11.5 4.1 11.5 10.8 0 7.2-5.1 11.2-13 11.2H20V20Zm9 7.3h1.4c2.8 0 4.3 1.4 4.3 3.6 0 2.3-1.6 3.7-4.3 3.7H29v-7.3Z" fill="#fff" />
      <path d="M30 41.5h9.6l4.4 8.5H39l-2.7-5.1-3.2 5.1h-5.7l5.4-8.5Z" fill="#fff" opacity="0.9" />
    </svg>
  );
}

export function DashboardIcon(props) {
  return (
    <IconBase {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="4.5" rx="2" />
      <rect x="3.5" y="13.5" width="4.5" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
      <path d="M3.5 20.5h17" />
    </IconBase>
  );
}

export function CoursesIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-11Z" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </IconBase>
  );
}

export function DocumentsIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M7 4.5h7l5 5V18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2Z" />
      <path d="M14 4.5V10h5" />
      <path d="M8 14h7M8 17h7" />
    </IconBase>
  );
}

export function TasksIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M8.5 4.5h7" />
      <path d="M7 8h10l1 11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2l1-11Z" />
      <path d="M9.5 12.5l1.5 1.5 3-3.5" />
    </IconBase>
  );
}

export function QuizzesIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M7 5.5A2.5 2.5 0 0 1 9.5 3h5A2.5 2.5 0 0 1 17 5.5v13A2.5 2.5 0 0 1 14.5 21h-5A2.5 2.5 0 0 1 7 18.5v-13Z" />
      <path d="M10 8h4M10 12h4M10 16h3" />
    </IconBase>
  );
}

export function AssistantIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M12 3.5A7.5 7.5 0 0 0 4.5 11v4.2A2.3 2.3 0 0 0 6.8 17.5h2.2l1.6 3 1.6-3h2.2a2.3 2.3 0 0 0 2.3-2.3V11A7.5 7.5 0 0 0 12 3.5Z" />
      <path d="M9.5 11.5h5M9.5 14.5h3.5" />
    </IconBase>
  );
}

export function SearchIcon(props) {
  return (
    <IconBase {...props}>
      <circle cx="11" cy="11" r="5.5" />
      <path d="M16 16l4.5 4.5" />
    </IconBase>
  );
}

export function BellIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M15 17h5l-1.1-1.6A3 3 0 0 1 18 13.5V10a6 6 0 1 0-12 0v3.5a3 3 0 0 1-.9 1.9L4 17h5" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </IconBase>
  );
}

export function MoonIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M20 14.5A7.5 7.5 0 0 1 9.5 4a7.8 7.8 0 1 0 10.5 10.5Z" />
    </IconBase>
  );
}

export function SunIcon(props) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </IconBase>
  );
}

export function ArrowRightIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M5 12h13" />
      <path d="M13 6l6 6-6 6" />
    </IconBase>
  );
}

export function SparkIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6-5.6-1.9 5.6-1.9L12 2.5Z" />
    </IconBase>
  );
}

export function CheckIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M5 12.5l4 4L19 2.5" />
    </IconBase>
  );
}

export function PencilIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M4 20.5l4.2-1 9.8-9.8a2.1 2.1 0 1 0-3-3L5.2 16.3 4 20.5Z" />
      <path d="M13.5 6.5l4 4" />
    </IconBase>
  );
}

export function PlusIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M12 5v14M5 12h14" />
    </IconBase>
  );
}

export function ProfileIcon(props) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 18.5c1.8-2.8 4.3-4.2 7-4.2s5.2 1.4 7 4.2" />
    </IconBase>
  );
}

export function MailIcon(props) {
  return (
    <IconBase {...props}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M4.5 7l7.5 6 7.5-6" />
    </IconBase>
  );
}

export function LockIcon(props) {
  return (
    <IconBase {...props}>
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8.5 10V8a3.5 3.5 0 0 1 7 0v2" />
    </IconBase>
  );
}

export function ChevronDownIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M6 9l6 6 6-6" />
    </IconBase>
  );
}

export function FileIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M7 4.5h7l5 5V18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2Z" />
      <path d="M14 4.5v5h5" />
    </IconBase>
  );
}

export function TrendingIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M4 16.5l6-6 4 4 7-9" />
      <path d="M16 5.5h4v4" />
    </IconBase>
  );
}

export function BookOpenIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v15H6.5A2.5 2.5 0 0 0 4 21.5v-15Z" />
      <path d="M4 6.5v15M20 19V4" />
    </IconBase>
  );
}

export function DownloadIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M12 4v10" />
      <path d="M8 20h8" />
      <path d="m7 16 5 5 5-5" />
    </IconBase>
  );
}
