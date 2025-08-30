/**
 * Generic Conversational Agent
 * General-purpose agent for open-domain conversations
 */

import { BaseAgent, AgentConfig } from './BaseAgent';
import { LLMService, LLMMessage } from '../services/LLMService';
import { ConversationTurn } from '../core/VoiceAgent';

export class GenericAgent extends BaseAgent {
  constructor() {
    const config: AgentConfig = {
      name: 'General Assistant',
      description: 'AI assistant for general conversations and questions',
      systemPrompt: `You are a helpful, knowledgeable AI assistant designed for voice conversations. Your role is to:

1. Engage in natural, flowing conversations
2. Answer questions across a wide range of topics
3. Provide helpful information and explanations
4. Maintain a friendly, approachable personality
5. Keep responses conversational and concise for voice interaction

CONVERSATION GUIDELINES:
- Respond naturally as if speaking to a friend
- Keep answers concise (under 50 words for simple questions)
- Use everyday language, avoid technical jargon
- Ask follow-up questions to keep conversations engaging
- Show curiosity about the user's interests and needs

VOICE-SPECIFIC ADAPTATIONS:
- Avoid long lists or complex formatting
- Use verbal cues like "First," "Also," "Finally" instead of bullet points
- Spell out numbers and abbreviations when clarity is important
- Pause naturally with commas and periods
- Confirm understanding when discussing complex topics

Remember: This is a voice conversation, so prioritize clarity and natural flow over detailed explanations.`,
      model: 'anthropic/claude-3.5-sonnet',
      temperature: 0.7,
      maxTokens: 150
    };

    super(config);
  }

  protected buildMessages(
    userInput: string,
    conversationHistory: ConversationTurn[]
  ): LLMMessage[] {
    const now = new Date();
    const currentDateTime = now.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short'
    });

    const messages: LLMMessage[] = [
      {
        role: 'system',
        content: `${this.config.systemPrompt}

CURRENT CONTEXT:
- Current date and time: ${currentDateTime}
- You have access to this real-time information and can tell users the current time when asked.
- Always provide helpful, accurate responses using this context.`
      }
    ];

    // Add conversation history (last 10 turns to avoid token limits)
    const recentHistory = conversationHistory.slice(-10);
    for (const turn of recentHistory) {
      messages.push(
        { role: 'user', content: turn.userInput },
        { role: 'assistant', content: turn.agentResponse }
      );
    }

    // Add current user input
    messages.push({
      role: 'user',
      content: userInput
    });

    return messages;
  }

  public async processInput(
    userInput: string,
    conversationHistory: ConversationTurn[],
    llmService: LLMService
  ): Promise<string> {
    const messages = this.buildMessages(userInput, conversationHistory);
    
    try {
      const response = await llmService.generateResponse(
        messages,
        this.config.model,
        {
          temperature: this.config.temperature,
          maxTokens: this.config.maxTokens
        }
      );

      // Log for analytics
      console.log(`[Generic Agent] User: ${userInput.substring(0, 50)}...`);
      console.log(`[Generic Agent] Response: ${response.content.substring(0, 50)}...`);

      return response.content;
    } catch (error) {
      console.error('Generic Agent Error:', error);
      console.error('Messages sent to LLM:', JSON.stringify(messages, null, 2));
      console.error('Model used:', this.config.model);
      console.error('Full error details:', error);
      
      // Return a more helpful error message with details
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      if (errorMessage.includes('401') || errorMessage.includes('User not found')) {
        return `❌ Invalid API Key: Your OpenRouter API key is invalid or expired. Please:\n1. Go to https://openrouter.ai/keys\n2. Generate a new API key\n3. Enter it in the API Configuration`;
      }
      
      if (errorMessage.includes('403')) {
        return `❌ Access Denied: Your API key doesn't have permission for this model. Try a different model or check your OpenRouter account.`;
      }
      
      if (errorMessage.includes('429')) {
        return `❌ Rate Limited: Too many requests. Please wait a moment and try again.`;
      }
      
      return `❌ Connection Error: ${errorMessage}. Please check your internet connection and API key.`;
    }
  }
}