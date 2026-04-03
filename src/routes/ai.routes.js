const express = require('express');
const router = express.Router();
const aiService = require('../services/ai.service');
const { validate, aiSchemas } = require('../middleware/validation');
const User = require('../models/User.model');
const { APIError } = require('../middleware/errorHandler');

/**
 * @route   POST /api/v1/ai/chat
 * @desc    Chat with AI assistant
 * @access  Private
 */
router.post('/chat', validate(aiSchemas.chat), async (req, res, next) => {
  try {
    const { message, context, temperature, maxTokens } = req.body;
    const user = req.user;

    const messages = [];
    
    // Add context if provided
    if (context) {
      messages.push({
        role: 'system',
        content: `Previous context: ${context}`
      });
    }
    
    // Add user message
    messages.push({
      role: 'user',
      content: message
    });

    // Get AI response
    const aiResponse = await aiService.chatCompletion(messages, {
      temperature: temperature || 0.7,
      max_tokens: maxTokens || 500
    });

    // Update user's AI usage
    const tokensUsed = aiService.estimateTokens(message) + aiService.estimateTokens(aiResponse.content);
    await user.updateAIUsage(tokensUsed);

    res.json({
      success: true,
      data: {
        response: aiResponse.content,
        usage: aiResponse.usage,
        tokensUsed,
        model: aiResponse.model
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/v1/ai/generate
 * @desc    Generate content (email, summary, article, code, etc.)
 * @access  Private
 */
router.post('/generate', validate(aiSchemas.generateContent), async (req, res, next) => {
  try {
    const { prompt, type = 'other', tone, length } = req.body;
    const user = req.user;

    // Build enhanced prompt based on type and options
    let enhancedPrompt = prompt;
    
    if (tone) {
      enhancedPrompt = `Write in a ${tone} tone: ${enhancedPrompt}`;
    }
    
    if (length) {
      enhancedPrompt = `Write a ${length} version: ${enhancedPrompt}`;
    }

    const aiResponse = await aiService.generateContent(enhancedPrompt, type);

    // Update user's AI usage
    const tokensUsed = aiService.estimateTokens(prompt) + aiService.estimateTokens(aiResponse.content);
    await user.updateAIUsage(tokensUsed);

    res.json({
      success: true,
      data: {
        content: aiResponse.content,
        type,
        usage: aiResponse.usage,
        tokensUsed,
        model: aiResponse.model
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/v1/ai/autofill
 * @desc    Smart form autofill
 * @access  Private
 */
router.post('/autofill', validate(aiSchemas.autofill), async (req, res, next) => {
  try {
    const { fields, context } = req.body;
    const user = req.user;

    const autofillData = await aiService.autofillForm(fields, context);

    // Update user's AI usage
    const tokensUsed = aiService.estimateTokens(context) + aiService.estimateTokens(JSON.stringify(autofillData));
    await user.updateAIUsage(tokensUsed);

    res.json({
      success: true,
      data: {
        autofill: autofillData,
        tokensUsed
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/v1/ai/analyze-sentiment
 * @desc    Analyze text sentiment
 * @access  Private
 */
router.post('/analyze-sentiment', async (req, res, next) => {
  try {
    const { text } = req.body;
    
    if (!text || text.trim().length === 0) {
      throw new APIError('Text is required for sentiment analysis', 400);
    }

    const sentiment = await aiService.analyzeSentiment(text);

    // Update user's AI usage
    const tokensUsed = aiService.estimateTokens(text);
    await req.user.updateAIUsage(tokensUsed);

    res.json({
      success: true,
      data: {
        sentiment,
        tokensUsed
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/v1/ai/models
 * @desc    Get available AI models (placeholder for future expansion)
 * @access  Private
 */
router.get('/models', async (req, res) => {
  res.json({
    success: true,
    data: {
      models: [
        {
          id: 'gpt-3.5-turbo',
          name: 'GPT-3.5 Turbo',
          description: 'Fast and cost-effective for most tasks',
          maxTokens: 4096
        },
        {
          id: 'gpt-4',
          name: 'GPT-4',
          description: 'More capable and creative, better at complex tasks',
          maxTokens: 8192
        }
      ],
      currentModel: process.env.OPENAI_MODEL || 'gpt-3.5-turbo'
    }
  });
});

/**
 * @route   GET /api/v1/ai/usage
 * @desc    Get current user's AI usage statistics
 * @access  Private
 */
router.get('/usage', async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    res.json({
      success: true,
      data: {
        usage: user.aiUsage,
        limits: {
          dailyTokens: 10000, // Example limit
          monthlyRequests: 1000 // Example limit
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;