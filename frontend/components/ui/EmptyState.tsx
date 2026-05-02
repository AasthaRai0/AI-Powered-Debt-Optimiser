import React from 'react';
import { Plus, TrendingDown, Sparkles } from 'lucide-react';
import '../../styles/EmptyState.css';

interface EmptyStateProps {
  onAddDebt: () => void;
}

export default function EmptyState({ onAddDebt }: EmptyStateProps) {
  return (
    <div className="empty-state-container">

      {/* Icon stack with hover effect */}
      <div className="empty-icon-wrapper">
        <div className="empty-main-icon">
          <TrendingDown size={32} strokeWidth={1.8} />
        </div>

        <div className="empty-sparkle-badge">
          <Sparkles size={14} strokeWidth={2} />
        </div>
      </div>

      {/* Messaging */}
      <h3 className="empty-title">
        Your Journey Starts Here
      </h3>
      <p className="empty-description">
        Add your first liability and let our AI engine calculate the most efficient path to clear your debt.
      </p>

      {/* CTA */}
      <button className="btn-empty-cta" onClick={onAddDebt}>
        <Plus size={18} strokeWidth={2.5} />
        Add Your First Debt
      </button>

      {/* Subtle Hint */}
      <p className="empty-hint">
        Secure • Private • AI Optimized
      </p>
    </div>
  );
}