import { Agent } from '@strands-agents/sdk'
import type { Model, MessageData } from '@strands-agents/sdk'

async function buildModel(): Promise<Model> {
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase()
  const modelId = process.env.LLM_MODEL || 'gemini-3.8-flash'
  if (provider === 'openai') {
    const { OpenAIModel } = await import('@strands-agents/sdk/models/openai')
    return new OpenAIModel({
      api: 'chat',
      apiKey: process.env.LLM_API_KEY,
      clientConfig: process.env.LLM_BASE_URL ? { baseURL: process.env.LLM_BASE_URL } : undefined,
      modelId,
    })
  }
  if (provider === 'anthropic') {
    const { AnthropicModel } = await import('@strands-agents/sdk/models/anthropic')
    return new AnthropicModel({ apiKey: process.env.LLM_API_KEY, modelId })
  }
  const { GoogleModel } = await import('@strands-agents/sdk/models/google')
  return new GoogleModel({ apiKey: process.env.LLM_API_KEY || process.env.GEMINI_API_KEY, modelId })
}

export type GeminiHistoryPart = { role: 'user' | 'model'; parts: { text?: string }[] }

function fromGeminiHistory(history: GeminiHistoryPart[]): MessageData[] {
  return history.map((turn) => ({
    role: turn.role === 'model' ? 'assistant' : 'user',
    content: turn.parts.filter((p) => typeof p.text === 'string').map((p) => ({ type: 'textBlock', text: p.text! })),
  }))
}

export async function chatWithLlm(
  message: string,
  conversationHistory: GeminiHistoryPart[] = []
) {
  try {
    const model = await buildModel()
    const agent = new Agent({ model, messages: fromGeminiHistory(conversationHistory) })
    const result = await agent.invoke(message)
    const text = result.lastMessage.content
      .filter((b): b is Extract<typeof b, { type: 'textBlock' }> => b.type === 'textBlock')
      .map((b) => b.text)
      .join('')
    return { success: true, message: text, error: null }
  } catch (error) {
    console.error('LLM Error:', error)
    return { success: false, message: null, error: error instanceof Error ? error.message : 'Unknown error occurred' }
  }
}

export async function getFitnessAdvice(
  userContext: {
    age?: number
    weight?: number
    height?: number
    activityLevel?: string
    goals?: string
  },
  question: string
) {
  const contextPrompt = `
You are FitSync, a helpful fitness and nutrition coach. 

User Context:
- Age: ${userContext.age || 'Not specified'}
- Weight: ${userContext.weight || 'Not specified'} kg
- Height: ${userContext.height || 'Not specified'} cm
- Activity Level: ${userContext.activityLevel || 'Not specified'}
- Goals: ${userContext.goals || 'Not specified'}

Please provide helpful, accurate, and safe fitness and nutrition advice. Always recommend consulting with healthcare professionals for medical concerns. Keep responses concise but informative.
`

  return chatWithLlm(`${contextPrompt}\n\nUser Question: ${question}`)
}
