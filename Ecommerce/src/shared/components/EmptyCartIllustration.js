import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { COLORS } from '@constants/colors';

const DEFAULT_SIZE = 148;
const VIEWBOX_SIZE = 148;
const HALO_SOFT = '#EFF6FF';
const HALO_RING = '#BFDBFE';
const GROUND_SHADOW = '#E2E8F0';
const CART_FRAME = '#64748B';
const CART_TINT = '#DBEAFE';
const CART_RIB = '#CBD5E1';
const PARCEL_SHADE = '#F59E0B';

/** Dimensional vector illustration of a cart ready to be filled. */
const EmptyCartIllustration = ({ size = DEFAULT_SIZE }) => (
  <Svg width={size} height={size} viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`} fill="none">
    <Circle cx="74" cy="74" r="60" fill={HALO_SOFT} />
    <Circle
      cx="74"
      cy="74"
      r="49"
      stroke={HALO_RING}
      strokeWidth={1.5}
      strokeDasharray="5 5"
    />
    <Ellipse cx="76" cy="119" rx="34" ry="5" fill={GROUND_SHADOW} />

    {/* Floating parcel ready to drop into the basket */}
    <G transform="translate(64 21) rotate(-8)">
      <Rect x="0" y="0" width="24" height="20" rx="4" fill={COLORS.ctaYellow} />
      <Rect x="9" y="0" width="6" height="8" rx="1" fill={PARCEL_SHADE} />
      <Line x1="5" y1="13" x2="14" y2="13" stroke={PARCEL_SHADE} strokeWidth={2} strokeLinecap="round" />
    </G>

    {/* Subtle sparkle accents */}
    <Path
      d="M40 38 L42 43 L47 45 L42 47 L40 52 L38 47 L33 45 L38 43 Z"
      fill={COLORS.primary}
    />
    <Circle cx="110" cy="40" r="3" fill={COLORS.ctaYellow} />
    <Circle cx="34" cy="68" r="2.2" fill={HALO_RING} />

    {/* Shopping basket & frame */}
    <Path d="M46 58 H114 L103 97 H55 L46 58 Z" fill={COLORS.white} />
    <Path d="M51 64 H108 L100 94 H58 L51 64 Z" fill={CART_TINT} />
    <Line x1="65" y1="61" x2="68" y2="95" stroke={CART_RIB} strokeWidth={2.5} strokeLinecap="round" />
    <Line x1="80" y1="61" x2="80" y2="95" stroke={CART_RIB} strokeWidth={2.5} strokeLinecap="round" />
    <Line x1="95" y1="61" x2="92" y2="95" stroke={CART_RIB} strokeWidth={2.5} strokeLinecap="round" />

    <Path
      d="M27 42 H41 L55 97 H103 L114 58 H46"
      stroke={CART_FRAME}
      strokeWidth={3.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Line x1="25" y1="42" x2="35" y2="42" stroke={COLORS.primary} strokeWidth={5.2} strokeLinecap="round" />

    {/* Cart wheels */}
    <Circle cx="62" cy="111" r="7.5" fill={CART_FRAME} />
    <Circle cx="62" cy="111" r="3" fill={HALO_SOFT} />
    <Circle cx="96" cy="111" r="7.5" fill={CART_FRAME} />
    <Circle cx="96" cy="111" r="3" fill={HALO_SOFT} />
  </Svg>
);

export default EmptyCartIllustration;
