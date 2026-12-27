import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-250 -250 500 500"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="alnArmGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c81e1e" />
          <stop offset="50%" stopColor="#8a0303" />
          <stop offset="100%" stopColor="#4d0101" />
        </linearGradient>
        <g id="alnBlade">
          <path
            d="M 0,0 L 95,0 Q 115,0 115,20 L 115,35 Q 115,45 105,45 L -25,45 Z"
            fill="url(#alnArmGrad)"
            stroke="#260000"
            strokeWidth="3"
          />
        </g>
      </defs>
      <g>
        <g transform="rotate(0) translate(0, -95)"><use href="#alnBlade" /></g>
        <g transform="rotate(60) translate(0, -95)"><use href="#alnBlade" /></g>
        <g transform="rotate(120) translate(0, -95)"><use href="#alnBlade" /></g>
        <g transform="rotate(180) translate(0, -95)"><use href="#alnBlade" /></g>
        <g transform="rotate(240) translate(0, -95)"><use href="#alnBlade" /></g>
        <g transform="rotate(300) translate(0, -95)"><use href="#alnBlade" /></g>
      </g>
      <polygon
        points="0,-92 80,-46 80,46 0,92 -80,46 -80,-46"
        fill="#f8fafc"
        stroke="#4d0101"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <text
        x="0"
        y="34"
        fontFamily="Arial, sans-serif"
        fontSize="118"
        fontWeight="900"
        textAnchor="middle"
        fill="#8a0303"
      >
        A
      </text>
    </svg>
  );
};
