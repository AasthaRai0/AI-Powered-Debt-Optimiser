import React from 'react';
import '../../styles/StatCard.css'; // CSS Import

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  gradient: string;
  glow?: string;
  trend?: { value: string; up: boolean };
  badge?: string;
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon,
  gradient,
  glow = '',
  trend,
  badge,
}: StatCardProps) {
  return (
    <div className={`stat-card ${glow}`}>
      {/* Background Ambient Blur */}
      <div 
        className="ambient-glow" 
        style={{ background: gradient }} 
      />

      <div className="stat-top-row">
        {/* Styled Icon Box */}
        <div 
          className="stat-icon-box"
          style={{ 
            background: `${gradient}15`, 
            border: `1px solid ${gradient}30`,
            color: '#fff'
          }}
        >
          {icon}
        </div>

        {/* Badge or Trend Logic */}
        {badge ? (
          <span className="stat-badge">{badge}</span>
        ) : trend ? (
          <span className={`stat-trend ${trend.up ? 'trend-up' : 'trend-down'}`}>
            {trend.up ? '↑' : '↓'} {trend.value}
          </span>
        ) : null}
      </div>

      <div className="stat-info">
        <p className="stat-label">{title}</p>
        <h2 className="stat-value">{value}</h2>
        {subtitle && <p className="stat-subtitle">{subtitle}</p>}
      </div>
    </div>
  );
}