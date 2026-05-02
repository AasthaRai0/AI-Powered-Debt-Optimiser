const express = require('express');
const router = express.Router();
const Budget = require('../models/Budget');
const { protect } = require('../middleware/authMiddleware');

// Get user budget
router.get('/', protect, async (req, res) => {
  try {
    let budget = await Budget.findOne({ userId: req.user.id });
    
    if (!budget) {
      // Create empty budget if not exists
      budget = await Budget.create({ userId: req.user.id, monthlyIncome: 6000, monthlyExpenses: 3800 });
    }

    res.status(200).json({
      monthlyIncome: budget.monthlyIncome,
      monthlyExpenses: budget.monthlyExpenses,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update or set user budget
router.put('/', protect, async (req, res) => {
  try {
    let budget = await Budget.findOne({ userId: req.user.id });

    if (!budget) {
      budget = await Budget.create({ ...req.body, userId: req.user.id });
    } else {
      budget.monthlyIncome = req.body.monthlyIncome ?? budget.monthlyIncome;
      budget.monthlyExpenses = req.body.monthlyExpenses ?? budget.monthlyExpenses;
      await budget.save();
    }

    res.status(200).json({
      monthlyIncome: budget.monthlyIncome,
      monthlyExpenses: budget.monthlyExpenses,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
