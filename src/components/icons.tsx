import type { ReactNode, SVGProps } from 'react';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  size?: number;
}

/** Single 20px grid, 1.5px stroke, round caps/joins. */
function Svg({ size = 20, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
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
      <path d="M3 6.5h2.6l1.2-1.9h6.4l1.2 1.9H17a1.3 1.3 0 0 1 1.3 1.3v7A1.3 1.3 0 0 1 17 16.1H3a1.3 1.3 0 0 1-1.3-1.3v-7A1.3 1.3 0 0 1 3 6.5Z" />
      <circle cx="10" cy="11.2" r="2.9" />
    </Svg>
  );
}

export function CameraOffIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 6.5h2.6l1.2-1.9h6.4l1.2 1.9H17a1.3 1.3 0 0 1 1.3 1.3v7A1.3 1.3 0 0 1 17 16.1H3a1.3 1.3 0 0 1-1.3-1.3v-7A1.3 1.3 0 0 1 3 6.5Z" />
      <path d="M3.2 3.2 16.8 16.8" />
    </Svg>
  );
}

export function MirrorIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 2.8v14.4" strokeDasharray="2.2 2.4" />
      <path d="M7.6 6.2 3.8 10l3.8 3.8V6.2ZM12.4 6.2l3.8 3.8-3.8 3.8V6.2Z" />
    </Svg>
  );
}

export function ShuffleIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M2.8 6h2.4c3.8 0 5.4 8 9.6 8H17M2.8 14h2.4c1.2 0 2.2-.8 3.1-2M11.6 7.7c.9-1 2-1.7 3.2-1.7H17" />
      <path d="m14.8 3.8 2.4 2.2-2.4 2.2M14.8 11.8l2.4 2.2-2.4 2.2" />
    </Svg>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 3v9.2m0 0 3.2-3.2M10 12.2 6.8 9" />
      <path d="M3.8 13.8v1.8a1.5 1.5 0 0 0 1.5 1.5h9.4a1.5 1.5 0 0 0 1.5-1.5v-1.8" />
    </Svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 5.8h13M8 5.8V4h4v1.8M5.4 5.8l.7 10.2a1.2 1.2 0 0 0 1.2 1.1h5.4a1.2 1.2 0 0 0 1.2-1.1l.7-10.2M8.3 9.1v4.6M11.7 9.1v4.6" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m5 5 10 10M15 5 5 15" />
    </Svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="8.6" width="12" height="8.4" rx="1.6" />
      <path d="M6.8 8.6V6.4a3.2 3.2 0 0 1 6.4 0v2.2" />
      <circle cx="10" cy="12.8" r="1.2" />
    </Svg>
  );
}

export function HelpIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10" cy="10" r="7.3" />
      <path d="M8 7.8a2.1 2.1 0 1 1 3 1.9c-.7.4-.9.8-.9 1.5" />
      <path d="M10 13.8h.01" strokeWidth={1.9} />
    </Svg>
  );
}

export function VolumeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.2 8v4h2.9l3.8 3.1V4.9L6.1 8H3.2Z" />
      <path d="M12.9 7.8a3.3 3.3 0 0 1 0 4.4M15.1 5.8a6.2 6.2 0 0 1 0 8.4" />
    </Svg>
  );
}

export function VolumeOffIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.2 8v4h2.9l3.8 3.1V4.9L6.1 8H3.2Z" />
      <path d="m13.2 7.9 4.2 4.2m0-4.2-4.2 4.2" />
    </Svg>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m12 5-5 5 5 5" />
    </Svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m8 5 5 5-5 5" />
    </Svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m5 7.8 5 4.8 5-4.8" />
    </Svg>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M16.8 10a6.8 6.8 0 1 1-2-4.8" />
      <path d="M16.8 3.6v4.1h-4.1" />
    </Svg>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 12.2V3.4m0 0L6.8 6.6M10 3.4l3.2 3.2" />
      <path d="M4.2 10.2v4.4a1.8 1.8 0 0 0 1.8 1.8h8a1.8 1.8 0 0 0 1.8-1.8v-4.4" />
    </Svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="7.2" y="7.2" width="8.8" height="8.8" rx="2" />
      <path d="M12.8 7.2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v4.8a2 2 0 0 0 2 2h1.2" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m4.4 10.4 3.6 3.6 7.6-8.2" />
    </Svg>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9.4 3.1 10.7 6.9 14.5 8.2 10.7 9.5 9.4 13.3 8.1 9.5 4.3 8.2 8.1 6.9 9.4 3.1Z" />
      <path d="M15.2 12.6v3M13.7 14.1h3" />
    </Svg>
  );
}

/** Paper mug glyph that sits inside the signal brand square. */
export function MugMark({ size = 20, ...rest }: IconProps) {
  return (
    <Svg size={size} strokeWidth={1.6} {...rest}>
      <path d="M4.4 8.2h8.8v4.2a2.9 2.9 0 0 1-2.9 2.9H7.3a2.9 2.9 0 0 1-2.9-2.9V8.2Z" />
      <path d="M13.2 9.4h1.3a1.9 1.9 0 0 1 0 3.8h-1.3" />
      <path d="M6.6 5.6c-.5-.7.5-1.1 0-1.8M9.6 5.6c-.5-.7.5-1.1 0-1.8" />
    </Svg>
  );
}
