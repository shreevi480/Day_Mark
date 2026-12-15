import React, { useId } from 'react';
import './Common.css';

export function ProgressRing({ percentage, size = 104, strokeWidth = 8, empty = false }) {
  const gradientId = useId();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = empty || percentage === null ? 0 : Math.max(0, Math.min(100, percentage));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeValue =
    clamped === 0 ? 'var(--border-color)' : `url(#${gradientId})`;

  return (
    <div className="dm-progress-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9F85C7" />
            <stop offset="55%" stopColor="#B9D4B8" />
            <stop offset="100%" stopColor="#7FA97E" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="rgba(255, 252, 255, 0.72)"
          stroke="var(--border-color)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeValue}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 320ms ease, stroke 240ms ease' }}
        />
      </svg>
      <div className="dm-progress-ring-label">
        {empty || percentage === null ? (
          <span className="dm-progress-ring-empty">—</span>
        ) : (
          <>
            <span className="dm-progress-ring-value">{clamped}</span>
            <span className="dm-progress-ring-unit">%</span>
          </>
        )}
      </div>
    </div>
  );
}
