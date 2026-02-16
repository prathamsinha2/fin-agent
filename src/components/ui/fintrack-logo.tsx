"use client";

import { useId } from "react";

interface FinTrackLogoProps {
  size?: number;
  className?: string;
}

export function FinTrackLogo({ size = 40, className = "" }: FinTrackLogoProps) {
  const id = useId();
  const gradId = `ftGrad-${id}`;
  const glowId = `ftGlow-${id}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-label="FinTrack logo"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="50%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#00D9FF" />
        </linearGradient>
        <filter id={glowId}>
          <feGaussianBlur stdDeviation="3" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path d="M20 50 L50 20 L80 50 L50 80 Z" fill={`url(#${gradId})`} opacity="0.15" />
      <path
        d="M30 50 L50 30 L70 50"
        stroke={`url(#${gradId})`}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#${glowId})`}
      />
      <circle cx="50" cy="55" r="10" fill={`url(#${gradId})`} filter={`url(#${glowId})`} />
      <path
        d="M35 70 L50 55 L65 70"
        stroke={`url(#${gradId})`}
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />
      <circle cx="30" cy="50" r="4" fill="#60A5FA" />
      <circle cx="70" cy="50" r="4" fill="#00D9FF" />
    </svg>
  );
}
