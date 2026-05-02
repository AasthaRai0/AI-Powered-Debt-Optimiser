import { useState } from 'react';
import type { Debt, DebtCategory } from '../types';
import { useApp } from '../context/AppContext';
import Modal from './ui/Modal';
import { IndianRupee, Percent, Calendar, Tag, CreditCard, Sparkles, ArrowRight, X } from 'lucide-react';
import '../styles/DebtForm.css';

const CATEGORIES: DebtCategory[] = [
  'Credit Card', 'Student Loan', 'Mortgage', 'Auto Loan', 'Personal Loan', 'Medical', 'Other',
];

interface DebtFormProps {
  onClose: () => void;
  editDebt?: Debt;
}

export default function DebtForm({ onClose, editDebt }: DebtFormProps) {
  const { addDebt, updateDebt } = useApp();
  const [form, setForm] = useState({
    name: editDebt?.name || '',
    amount: editDebt ? String(editDebt.amount) : '',
    interestRate: editDebt ? String(editDebt.interestRate) : '',
    minimumPayment: editDebt ? String(editDebt.minimumPayment) : '',
    dueDate: editDebt?.dueDate || '',
    category: editDebt?.category || '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.name.trim()) newErrors.name = 'Account name is required';
    if (!form.amount || isNaN(Number(form.amount))) newErrors.amount = 'Valid balance required';
    if (!form.category) newErrors.category = 'Please select a category';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: form.name,
      amount: +form.amount,
      originalAmount: +form.amount,
      interestRate: +form.interestRate,
      minimumPayment: +form.minimumPayment,
      dueDate: form.dueDate,
      category: form.category as DebtCategory,
    };

    editDebt ? updateDebt(editDebt.id, payload) : addDebt(payload);
    onClose();
  };

  return (
    <Modal onClose={onClose}>
      <form onSubmit={handleSubmit} className="debt-form-container">
        {/* Header */}
        <div className="df-header">
          <div className="df-header-left">
            <div className="df-icon-box">
              <CreditCard size={18} className="text-indigo-400" />
            </div>
            <div className="df-header-text">
              <h2>{editDebt ? 'Edit Debt' : 'Add New Debt'}</h2>
              <p>{editDebt ? 'Update your liability details' : 'Enter details to track & optimize'}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="df-close-btn">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="df-body">
          {/* Section: Account Info */}
          <div className="df-section">
            <p className="df-section-title">Account Info</p>
            
            <div className="df-field-group">
              <label className="df-label">Account Name <span className="text-red-400">*</span></label>
              <div className="df-input-wrapper">
                <input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className={`df-input ${errors.name ? 'error' : ''}`}
                  placeholder="Enter account name"
                  style={{ paddingLeft: '44px' }}
                />
                <CreditCard size={15} className="df-input-icon" style={{ left: '16px' }} />
              </div>
              {errors.name && <p className="error-text">{errors.name}</p>}
            </div>

            <div className="df-field-group">
              <label className="df-label"><Tag size={12} /> Category <span className="text-red-400">*</span></label>
              <div className="df-category-grid">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForm({ ...form, category: cat })}
                    className={`df-cat-chip ${form.category === cat ? 'active' : ''}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              {errors.category && <p className="error-text">{errors.category}</p>}
            </div>
          </div>

          <div className="df-divider" />

          {/* Section: Financial Details */}
          <div className="df-section">
            <p className="df-section-title">Financial Details</p>
            <div className="df-grid-2">
              <div className="df-field-group">
                <label className="df-label">Principal Amount <span className="text-red-400">*</span></label>
                <div className="df-input-wrapper">
                  <input
                    type="number"
                    value={form.amount}
                    onChange={e => setForm({ ...form, amount: e.target.value })}
                    className={`df-input ${errors.amount ? 'error' : ''}`}
                    placeholder="0.00"
                    style={{ paddingLeft: '36px' }}
                  />
                  <IndianRupee size={14} className="df-input-icon" style={{ left: '14px' }} />
                </div>
                {errors.amount && <p className="error-text">{errors.amount}</p>}
              </div>

              <div className="df-field-group">
                <label className="df-label">Interest Rate (%)</label>
                <div className="df-input-wrapper">
                  <input
                    type="number"
                    value={form.interestRate}
                    onChange={e => setForm({ ...form, interestRate: e.target.value })}
                    className="df-input"
                    placeholder="12.99"
                    step="0.01"
                    style={{ paddingLeft: '36px' }}
                  />
                  <Percent size={14} className="df-input-icon" style={{ left: '14px' }} />
                </div>
              </div>

              <div className="df-field-group">
                <label className="df-label">Minimum monthly Payment</label>
                <div className="df-input-wrapper">
                  <input
                    type="number"
                    value={form.minimumPayment}
                    onChange={e => setForm({ ...form, minimumPayment: e.target.value })}
                    className="df-input"
                    placeholder="25.00"
                    style={{ paddingLeft: '36px' }}
                  />
                  <IndianRupee size={14} className="df-input-icon" style={{ left: '14px' }} />
                </div>
              </div>

              <div className="df-field-group">
                <label className="df-label">Due Date</label>
                <div className="df-input-wrapper">
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={e => setForm({ ...form, dueDate: e.target.value })}
                    className="df-input"
                    style={{ paddingLeft: '36px', color: 'rgba(255,255,255,0.6)' }}
                  />
                  <Calendar size={14} className="df-input-icon" style={{ left: '14px' }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="df-footer">
          <button type="button" onClick={onClose} className="df-btn-cancel">Cancel</button>
          <button type="submit" className="df-btn-submit">
            <Sparkles size={14} />
            {editDebt ? 'Save Changes' : 'Analyze & Add'}
            <ArrowRight size={13} />
          </button>
        </div>
      </form>
    </Modal>
  );
}