import type { ReactNode, SVGProps } from 'react';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  size?: number;
}

function Svg({ size = 20, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 8.5h2.6l1.5-2.3h7.8l1.5 2.3H20a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5Z" />
      <circle cx="12" cy="13.6" r="3.6" />
    </Svg>
  );
}

export function CameraOffIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 8.5h2.6l1.5-2.3h7.8l1.5 2.3H20a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5Z" />
      <path d="M3.5 3.5 20.5 20.5" />
    </Svg>
  );
}

export function MirrorIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.5v17" strokeDasharray="2.6 2.8" />
      <path d="M9.3 7.6 4.6 12l4.7 4.4V7.6ZM14.7 7.6l4.7 4.4-4.7 4.4V7.6Z" />
    </Svg>
  );
}

export function ShuffleIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 7h3.2c4.6 0 6.4 10 11.6 10H21M3 17h3.2c1.5 0 2.7-1 3.8-2.5M14 9.3c1-1.3 2.2-2.3 3.8-2.3H21" />
      <path d="m18 4 3 3-3 3M18 14l3 3-3 3" />
    </Svg>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.5v11m0 0 4-4m-4 4-4-4" />
      <path d="M4.5 16.5v2.2a1.8 1.8 0 0 0 1.8 1.8h11.4a1.8 1.8 0 0 0 1.8-1.8v-2.2" />
    </Svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M9.5 7V4.8h5V7M6.5 7l.8 12.2a1.5 1.5 0 0 0 1.5 1.3h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7M10 11v5.5M14 11v5.5" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props} strokeWidth={2.6}>
      <path d="m5 12.5 4.6 4.5L19 6.5" />
    </Svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="3" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      <circle cx="12" cy="15.3" r="1.2" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.5c.7 5 3.8 8.1 8.8 9.5-5 1.4-8.1 4.5-8.8 9.5-.7-5-3.8-8.1-8.8-9.5C8.2 10.6 11.3 7.5 12 2.5Z" />
    </Svg>
  );
}

export function HelpIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1.1.9-1.1 1.8" />
      <path d="M12 16.7h.01" strokeWidth={2.6} />
    </Svg>
  );
}

export function VolumeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 9.5v5h3.4l4.6 3.8V5.7L7.4 9.5H4Z" />
      <path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.8a7.5 7.5 0 0 1 0 10.4" />
    </Svg>
  );
}

export function VolumeOffIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 9.5v5h3.4l4.6 3.8V5.7L7.4 9.5H4Z" />
      <path d="m16 9.5 5 5m0-5-5 5" />
    </Svg>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <Svg {...props} strokeWidth={2}>
      <path d="m14.5 6-6 6 6 6" />
    </Svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg {...props} strokeWidth={2}>
      <path d="m9.5 6 6 6-6 6" />
    </Svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <Svg {...props} strokeWidth={2}>
      <path d="m6 9.5 6 6 6-6" />
    </Svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <Svg {...props} strokeWidth={2}>
      <path d="M4.5 12h15m0 0-6-6m6 6-6 6" />
    </Svg>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M20.5 12a8.5 8.5 0 1 1-2.5-6" />
      <path d="M20.5 4.5V10H15" />
    </Svg>
  );
}

/** Little smiling mug mark for the brand lockup. */
export function MugMark({ size = 26, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <path d="M15.2 9.2c-1.9-1.7 1.7-2.8 0-4.7M22.4 9.2c-1.9-1.7 1.7-2.8 0-4.7" strokeWidth={2.2} />
      <path d="M8.8 14.2h19v11.4a5.2 5.2 0 0 1-5.2 5.2h-8.6a5.2 5.2 0 0 1-5.2-5.2V14.2Z" />
      <path d="M27.8 17.6h2.1a3.5 3.5 0 0 1 0 7h-2.1" />
      <circle cx="14.6" cy="21.4" r="1.45" fill="currentColor" stroke="none" />
      <circle cx="22" cy="21.4" r="1.45" fill="currentColor" stroke="none" />
      <path d="M15.3 25.4c1.7 2 4.6 2 6.3 0" strokeWidth={2.2} />
    </svg>
  );
}
