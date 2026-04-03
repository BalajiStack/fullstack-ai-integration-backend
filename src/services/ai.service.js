const axios = require('axios');
const { APIError } = require('../middleware/errorHandler');

class AIService {
  constructor() {
    this.openaiApiKey = process.env.OPENAI_API_KEY;
    this.openaiBaseUrl = 'https://api.openai.com/v1';
    this.defaultModel = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
    
    if (!this.openaiApiKey) {
      console.warn('⚠️ OPENAI_API_KEY not set. AI features will not work.');
    }
  }

  /**
   * Chat completion with OpenAI
   */
  async chatCompletion(messages, options = {}) {
    try {
      if (!this.openaiApiKey) {
        throw new APIError('OpenAI API key not configured', 500);
      }

      const {
        model = this.defaultModel,
        temperature = 0.7,
        max_tokens = 500,
        stream = false
      } = options;

      const response = await axios.post(
        `${this.openaiBaseUrl}/chat/completions`,
        {
          model,
          messages,
          temperature,
          max_tokens,
          stream
        },
        {
          headers: {
            'Authorization': `Bearer ${this.openaiApiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000 // 30 seconds timeout
        }
      );

      return {
        content: response.data.choices[0]?.message?.content || '',
        usage: response.data.usage,
        model: response.data.model,
        finish_reason: response.data.choices[0]?.finish_reason
      };
    } catch (error) {
      console.error('OpenAI API error:', error.response?.data || error.message);
      
      if (error.response?.status === 429) {
        throw new APIError('Rate limit exceeded. Please try again later.', 429);
      }
      
      if (error.response?.status === 401) {
        throw new APIError('Invalid OpenAI API key', 500);
      }
      
      throw new APIError(
        `AI service error: ${error.response?.data?.error?.message || error.message}`,
        500
      );
    }
  }

  /**
   * Generate content based on prompt and type
   */
  async generateContent(prompt, type = 'other', options = {}) {
    const systemPrompts = {
      email: 'You are a professional email writer. Write a clear, concise email based on the user\'s request.',
      summary: 'You are a summarization expert. Provide a concise summary of the given content.',
      article: 'You are a content writer. Write a well-structured article on the given topic.',
      code: 'You are a senior software engineer. Write clean, efficient code with explanations.',
      other: 'You are a helpful AI assistant. Provide a helpful response to the user\'s request.'
    };

    const systemPrompt = systemPrompts[type] || systemPrompts.other;
    
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt }
    ];

    // Adjust parameters based on type
    const defaultOptions = {
      temperature: type === 'code' ? 0.2 : 0.7,
      max_tokens: type === 'summary' ? 300 : 1000
    };

    const finalOptions = { ...defaultOptions, ...options };
    
    return this.chatCompletion(messages, finalOptions);
  }

  /**
   * Smart form autofill
   */
  async autofillForm(fields, context) {
    const prompt = `Based on the following context: "${context}"
    
Please provide values for these fields: ${fields.join(', ')}
    
Return the response as a JSON object with field names as keys and suggested values as strings.
Only return the JSON object, no additional text.`;

    const messages = [
      { 
        role: 'system', 
        content: 'You are a form autofill assistant. Extract information from context and provide appropriate values for form fields. Return only JSON.' 
      },
      { role: 'user', content: prompt }
    ];

    const response = await this.chatCompletion(messages, {
      temperature: 0.3,
      max_tokens: 500
    });

    try {
      // Try to parse JSON from response
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      // Fallback: create object with response as value for first field
      const result = {};
      fields.forEach((field, index) => {
        result[field] = index === 0 ? response.content : '';
      });
      return result;
    } catch (error) {
      console.error('Failed to parse AI response as JSON:', error);
      throw new APIError('Failed to parse AI response', 500);
    }
  }

  /**
   * Sentiment analysis
   */
  async analyzeSentiment(text) {
    const prompt = `Analyze the sentiment of the following text and return a JSON object with:
- sentiment: "positive", "negative", or "neutral"
- confidence: a number between 0 and 1
- key_phrases: array of key phrases that influenced the sentiment

Text: "${text}"`;

    const messages = [
      { 
        role: 'system', 
        content: 'You are a sentiment analysis expert. Analyze text sentiment and return JSON.' 
      },
      { role: 'user', content: prompt }
    ];

    const response = await this.chatCompletion(messages, {
      temperature: 0.1,
      max_tokens: 200
    });

    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      console.error('Failed to parse sentiment analysis:', error);
    }

    // Fallback
    return {
      sentiment: 'neutral',
      confidence: 0.5,
      key_phrases: []
    };
  }

  /**
   * Estimate token count (rough approximation)
   */
  estimateTokens(text) {
    // Rough approximation: 1 token ≈ 4 characters for English text
    return Math.ceil(text.length / 4);
  }
}

module.exports = new AIService();