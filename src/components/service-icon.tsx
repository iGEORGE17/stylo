import Svg, { Circle, Path } from 'react-native-svg';

import { ICON_STROKE } from '@/constants/theme';
import type { ServiceIconName } from '@/types/domain';

interface IconProps {
  size?: number;
  color: string;
  strokeWidth?: number;
}

/** Line icons copied from the Stitch service cards (some have no exact Lucide equivalent). */
const SERVICE_ICON_SHAPES: Record<ServiceIconName, React.ReactNode> = {
  scissors: (
    <>
      <Circle cx="6" cy="6" r="3" />
      <Path d="M8.12 8.12 12 12" />
      <Path d="M20 4 8.12 15.88" />
      <Circle cx="6" cy="18" r="3" />
      <Path d="M14.8 14.8 20 20" />
    </>
  ),
  grooming: (
    <>
      <Path d="M12 2v4" />
      <Path d="m4.93 4.93 2.83 2.83" />
      <Path d="M2 12h4" />
      <Path d="m19.07 4.93-2.83 2.83" />
      <Path d="M18 12h4" />
      <Circle cx="12" cy="14" r="4" />
    </>
  ),
  beard: (
    <>
      <Path d="M7 21h10" />
      <Path d="M12 21V7" />
      <Path d="M6 7h12l-1-4H7L6 7Z" />
    </>
  ),
  braid: (
    <>
      <Path d="M9 3c0 4 6 4 6 8s-6 4-6 8" />
      <Path d="M15 3c0 4-6 4-6 8s6 4 6 8" />
    </>
  ),
  wash: <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />,
  wig: (
    <>
      <Path d="M12 3a6 6 0 0 0-6 6v7a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V9a6 6 0 0 0-6-6Z" />
      <Path d="M9 9h6" />
    </>
  ),
};

export const SERVICE_ICON_LABEL: Record<ServiceIconName, string> = {
  scissors: 'Scissors',
  grooming: 'Grooming',
  beard: 'Beard',
  braid: 'Braiding',
  wash: 'Wash',
  wig: 'Wig',
};

function LineIcon({ size = 20, color, strokeWidth = ICON_STROKE, children }: IconProps & { children: React.ReactNode }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </Svg>
  );
}

export function ServiceIcon({ name, ...props }: IconProps & { name: ServiceIconName | null }) {
  return <LineIcon {...props}>{SERVICE_ICON_SHAPES[name ?? 'scissors']}</LineIcon>;
}

/** The "S" mark in the Stylo logo tile. */
export function BrandMark(props: IconProps) {
  return (
    <LineIcon {...props}>
      <Path d="M17 7a5 5 0 0 0-10 0c0 5 10 5 10 10a5 5 0 0 1-10 0" />
    </LineIcon>
  );
}
