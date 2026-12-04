import React from "react";

interface LogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
  lightText?: boolean;
}

export const SmartDevLabLogo: React.FC<LogoProps> = ({
  size = 34,
  showText = true,
  subtitle = "CS Hardware Lab",
  lightText = true,
}) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 11 }}>
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ flexShrink: 0 }}
    >
      <rect width="64" height="64" rx="14" fill="#09090b" />
      <rect x="2.5" y="2.5" width="59" height="59" rx="11.5" stroke="#27272a" strokeWidth="1.5" />
      <path
        d="M32 11L50 21.5V42.5L32 53L14 42.5V21.5L32 11Z"
        stroke="#10b981"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M23 26H41M23 32H35M23 38H41" stroke="#f4f4f5" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="41" cy="32" r="2.8" fill="#10b981" />
    </svg>
    {showText && (
      <div style={{ lineHeight: 1.15 }}>
        <div
          style={{
            fontWeight: 700,
            fontSize: "1rem",
            letterSpacing: "-0.025em",
            color: lightText ? "#fafafa" : "#09090b",
          }}
        >
          SmartDevLab
        </div>
        {subtitle && (
          <div
            style={{
              fontSize: "0.7rem",
              fontWeight: 500,
              color: lightText ? "#71717a" : "#71717a",
              marginTop: 2,
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    )}
  </div>
);
