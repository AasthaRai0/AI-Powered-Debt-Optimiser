import React, { useEffect } from 'react';
import '../../styles/Modal.css'; // Normal CSS Import

interface ModalProps {
  onClose: () => void;
  children: React.ReactNode;
  size?: 'md' | 'lg';
}

export default function Modal({ onClose, children, size = 'md' }: ModalProps) {
  useEffect(() => {
    // Close on Escape key
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);

    // Prevent background scrolling when modal is open
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = originalStyle;
    };
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* stopPropagation ensures clicking the modal content doesn't close it */}
      <div 
        className={`modal-container modal-${size}`} 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-body">
          {children}
        </div>
      </div>
    </div>
  );
}