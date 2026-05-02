const express = require('express');
const router = express.Router();
const Debt = require('../models/Debt');
const { protect } = require('../middleware/authMiddleware');

// Get all debts for a user
router.get('/', protect, async (req, res) => {
  try {
    const debts = await Debt.find({ userId: req.user.id });
    // Convert _id to id for the frontend
    const formattedDebts = debts.map(d => ({
      id: d._id.toString(),
      name: d.name,
      amount: d.amount,
      originalAmount: d.originalAmount,
      interestRate: d.interestRate,
      minimumPayment: d.minimumPayment,
      dueDate: d.dueDate.toISOString().split('T')[0], // format date for input type=date
      category: d.category,
      color: d.color,
    }));
    res.status(200).json(formattedDebts);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create a new debt
router.post('/', protect, async (req, res) => {
  try {
    const newDebt = await Debt.create({
      ...req.body,
      userId: req.user.id,
    });
    
    res.status(201).json({
      ...newDebt._doc,
      id: newDebt._id.toString()
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update a debt
router.put('/:id', protect, async (req, res) => {
  try {
    const debt = await Debt.findById(req.params.id);

    if (!debt) {
      return res.status(404).json({ message: 'Debt not found' });
    }

    if (debt.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const updatedDebt = await Debt.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.status(200).json({
      ...updatedDebt._doc,
      id: updatedDebt._id.toString()
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete a debt
router.delete('/:id', protect, async (req, res) => {
  try {
    const debt = await Debt.findById(req.params.id);

    if (!debt) {
      return res.status(404).json({ message: 'Debt not found' });
    }

    if (debt.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await debt.deleteOne();
    res.status(200).json({ id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
