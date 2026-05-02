const express = require('express');
const router = express.Router();
const axios = require('axios');
const { protect } = require('../middleware/authMiddleware');

async function callGemini(config, retries = 3) {
  try {
    return await axios(config);
  } catch (error) {
    if (error.response?.status === 503 && retries > 0) {
      console.log(`Retrying... (${retries})`);
      await new Promise(res => setTimeout(res, 2000*(4 - retries))); // Exponential backoff
      return callGemini(config, retries - 1);
    }
    throw error;
  }
}

router.post('/advice', protect, async (req, res) => {
  try {
    const { debts, budget } = req.body;

    // Validate API Key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ 
        message: 'AI API key not configured. Please add GEMINI_API_KEY to your environment variables.' 
      });
    }

    // Input validation
    if (!debts || !Array.isArray(debts) || debts.length === 0) {
      return res.status(400).json({ 
        message: 'Please provide at least one debt to analyze.' 
      });
    }

    // Calculations
    const totalDebt = debts.reduce((acc, d) => acc + (parseFloat(d.amount) || 0), 0);
    const monthlyIncome = parseFloat(budget?.monthlyIncome) || 0;
    const monthlyExpenses = parseFloat(budget?.monthlyExpenses) || 0;
    const available = monthlyIncome - monthlyExpenses;
    const totalMinPayment = debts.reduce((acc, d) => acc + (parseFloat(d.minimumPayment) || 0), 0);

    // Enhanced Prompt for better JSON response
    const prompt = `You are a professional financial advisor specializing in debt management. Analyze the following financial situation and provide actionable advice.

FINANCIAL DATA:
- Monthly Income: ₹${monthlyIncome.toLocaleString()}
- Monthly Expenses: ₹${monthlyExpenses.toLocaleString()}
- Available for Debt Repayment: ₹${available.toLocaleString()}
- Total Debt Amount: ₹${totalDebt.toLocaleString()}
- Total Minimum Payments: ₹${totalMinPayment.toLocaleString()}

DEBT DETAILS:
${debts.map((d, idx) => `${idx + 1}. ${d.name}: ₹${parseFloat(d.amount).toLocaleString()} @ ${d.interestRate}% APR (Min Payment: ₹${parseFloat(d.minimumPayment).toLocaleString()})`).join('\n')}

INSTRUCTIONS:
Provide debt repayment strategy recommendations. Return ONLY valid JSON without any markdown formatting, code blocks, or additional text.

Use this EXACT format:
{
  "summary": "Brief 2-3 sentence overview of their financial situation and primary recommendation",
  "recommendations": [
    "Specific actionable recommendation 1",
    "Specific actionable recommendation 2", 
    "Specific actionable recommendation 3",
    "Specific actionable recommendation 4",
    "Specific actionable recommendation 5"
  ],
  "strategy": "avalanche or snowball",
  "estimatedPayoffMonths": number,
  "potentialSavings": number
}`;

    console.log('🔄 Calling Gemini API...');

    const response = await callGemini({
      method: 'POST',
      url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`,
      headers: {
        'Content-Type': 'application/json'
      },
      data: {
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        }
      },
      timeout: 30000 // 30 second timeout
    });

    console.log('✅ Gemini API Response received');

    // Extract text from response
    const candidates = response.data?.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error('No response from AI model');
    }

    let textOutput = candidates[0]?.content?.parts?.[0]?.text;
    if (!textOutput) {
      throw new Error('Empty response from AI model');
    }

    console.log('📝 Raw AI Response:', textOutput);

    // Clean the response - remove markdown code blocks if present
    textOutput = textOutput
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    // Parse JSON response
    let parsed;
    try {
      parsed = JSON.parse(textOutput);
      
      // Validate required fields
      if (!parsed.summary || !parsed.recommendations) {
        throw new Error('Invalid response format');
      }

      // Ensure recommendations is an array
      if (!Array.isArray(parsed.recommendations)) {
        parsed.recommendations = [parsed.recommendations];
      }

      // Add default values if missing
      parsed.strategy = parsed.strategy || 'avalanche';
      parsed.estimatedPayoffMonths = parsed.estimatedPayoffMonths || Math.ceil(totalDebt / (available > 0 ? available : totalMinPayment));
      parsed.potentialSavings = parsed.potentialSavings || Math.round(totalDebt * 0.15);

    } catch (parseError) {
      console.error('❌ JSON Parse Error:', parseError.message);
      console.error('Raw text:', textOutput);
      
      // Fallback response if JSON parsing fails
      parsed = {
        summary: textOutput.substring(0, 300) || "Based on your financial situation, focus on paying off high-interest debts first while maintaining minimum payments on others.",
        recommendations: [
          `Prioritize the highest interest debt (${debts.sort((a, b) => b.interestRate - a.interestRate)[0]?.name})`,
          `Allocate ₹${Math.round(available * 0.7).toLocaleString()} towards debt repayment monthly`,
          "Consider debt consolidation if interest rates exceed 15%",
          "Build an emergency fund of 3-6 months expenses",
          "Track spending to find additional money for debt repayment"
        ],
        strategy: 'avalanche',
        estimatedPayoffMonths: Math.ceil(totalDebt / (available > 0 ? available : totalMinPayment)),
        potentialSavings: Math.round(totalDebt * 0.15)
      };
    }

    console.log('✅ Sending AI advice to client');

    res.status(200).json({
      success: true,
      data: parsed,
      metadata: {
        totalDebt,
        monthlyIncome,
        monthlyExpenses,
        availableForDebt: available,
        debtCount: debts.length
      }
    });

  } catch (error) {
    console.error("❌ AI Advice Error:", error.message);
    console.error("Error details:", error.response?.data || error);

    // Detailed error messages
    let errorMessage = "Error generating AI advice. Please try again.";
    let statusCode = 500;

    if (error.code === 'ECONNABORTED') {
      errorMessage = "Request timeout. Please try again.";
      statusCode = 504;
    } else if (error.response) {
      // API returned an error response
      statusCode = error.response.status;
      
      if (error.response.status === 400) {
        errorMessage = "Invalid API request. Please check your configuration.";
      } else if (error.response.status === 401 || error.response.status === 403) {
        errorMessage = "Invalid API key. Please check your GEMINI_API_KEY.";
      } else if (error.response.status === 429) {
        errorMessage = "API rate limit exceeded. Please try again later.";
      } else if (error.response.status === 503) {
        errorMessage = "AI service temporarily unavailable. Please try again later.";
      }
      
      console.error("API Error Response:", error.response.data);
    } else if (error.request) {
      // Request made but no response
      errorMessage = "Could not connect to AI service. Please check your internet connection.";
      statusCode = 503;
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      details: process.env.NODE_ENV === 'development' ? error.response?.data : undefined
    });
  }
});

// Test endpoint to verify API key
router.get('/test', protect, async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      return res.status(500).json({ 
        success: false,
        message: 'GEMINI_API_KEY not found in environment variables' 
      });
    }

    // Simple test request
    const response = await axios({
      method: 'POST',
      url: `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      data: {
        contents: [{
          parts: [{
            text: 'Say "API is working" in JSON format: {"status": "working", "message": "API is working"}'
          }]
        }]
      },
      timeout: 10000
    });

    res.json({
      success: true,
      message: 'Gemini API connection successful',
      model: 'gemini-1.5-flash-latest',
      response: response.data
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'API test failed',
      error: error.message,
      details: error.response?.data
    });
  }
});

module.exports = router;