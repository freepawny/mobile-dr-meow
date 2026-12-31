/**
 * @file Maskot vektor kucing-awan ramah DR. MEOWW untuk layar Welcome Hero (Ref 08).
 * @layer Components
 */

import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

/** Properti opsional ukuran maskot kucing-awan. */
export interface CatCloudMascotProps {
  width?: number;
  height?: number;
}

/**
 * Merender ilustrasi maskot SVG kucing-awan lembut tanpa emoji.
 * @param props Ukuran lebar dan tinggi opsional SVG.
 * @returns Elemen SVG dekoratif.
 */
export function CatCloudMascot({ width = 196, height = 184 }: CatCloudMascotProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 220 200"
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <Defs>
        <RadialGradient id="cloudBody" cx="42%" cy="32%" r="68%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="68%" stopColor="#F1F7FD" />
          <Stop offset="100%" stopColor="#CFE6FA" />
        </RadialGradient>
        <RadialGradient id="earInner" cx="50%" cy="40%" r="65%">
          <Stop offset="0%" stopColor="#D7EEFF" />
          <Stop offset="100%" stopColor="#85C9F7" />
        </RadialGradient>
      </Defs>
      <Path d="M56 76 C50 38 66 28 84 44 L96 66 Z" fill="url(#cloudBody)" />
      <Path d="M63 68 C60 46 69 41 79 50 L85 62 Z" fill="url(#earInner)" />
      <Path d="M164 76 C170 38 154 28 136 44 L124 66 Z" fill="url(#cloudBody)" />
      <Path d="M157 68 C160 46 151 41 141 50 L135 62 Z" fill="url(#earInner)" />
      <Path
        d="M52 128 C30 124 24 94 46 82 C44 62 68 50 86 60 C98 46 122 46 134 60 C152 50 176 62 174 82 C196 94 190 124 168 128 C164 156 138 168 110 168 C82 168 56 156 52 128 Z"
        fill="url(#cloudBody)"
      />
      <Ellipse cx="90" cy="106" rx="7" ry="12" fill="#131927" />
      <Ellipse cx="130" cy="106" rx="7" ry="12" fill="#131927" />
      <Circle cx="88" cy="101" r="2.2" fill="#FFFFFF" opacity={0.9} />
      <Circle cx="128" cy="101" r="2.2" fill="#FFFFFF" opacity={0.9} />
      <Path d="M106 118 Q110 122 114 118 Q110 125 106 118 Z" fill="#529ED1" />
      <Path
        d="M100 126 Q105 131 110 126 Q115 131 120 126"
        stroke="#1E293B"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
        opacity={0.72}
      />
      <Ellipse cx="74" cy="120" rx="8" ry="4.5" fill="#93D2FA" opacity={0.45} />
      <Ellipse cx="146" cy="120" rx="8" ry="4.5" fill="#93D2FA" opacity={0.45} />
      <Circle cx="42" cy="54" r="5" fill="#FFFFFF" opacity={0.7} />
      <Circle cx="182" cy="48" r="7" fill="#FFFFFF" opacity={0.55} />
      <Circle cx="192" cy="68" r="3.5" fill="#FFFFFF" opacity={0.65} />
    </Svg>
  );
}
