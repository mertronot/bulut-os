"use client";

import React from "react";

export function BulutLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <defs>
        <linearGradient
          id="bulutOsGrad"
          x1="8"
          y1="8"
          x2="56"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#007AFF" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#bulutOsGrad)" />
      <circle
        cx="32"
        cy="32"
        r="18"
        stroke="rgba(255,255,255,0.4)"
        strokeWidth="2"
      />
      <path
        d="M22 39h19a7 7 0 0 0 1.4-13.86A10 10 0 0 0 23 27a6.5 6.5 0 0 0-1 12Z"
        fill="#ffffff"
      />
      <circle cx="44" cy="21" r="3" fill="#BAE6FD" />
    </svg>
  );
}
