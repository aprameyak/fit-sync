import { NextRequest, NextResponse } from 'next/server'
import { chatWithLlm, getFitnessAdvice } from '@/lib/llm'
import { getUserId, unauthorized } from '@/lib/session'

export async function POST(request: NextRequest) {
  if (!(await getUserId())) return unauthorized()

  try {
    const { message, userContext, conversationHistory } = await request.json()

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required and must be a string' },
        { status: 400 }
      )
    }

    // If user context is provided, use fitness advice function
    if (userContext) {
      const result = await getFitnessAdvice(userContext, message)
      
      if (!result.success) {
        return NextResponse.json(
          { error: result.error },
          { status: 500 }
        )
      }

      return NextResponse.json({
        message: result.message,
        success: true
      })
    }

    // Otherwise, use regular chat
    const result = await chatWithLlm(message, conversationHistory)
    
    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      )
    }

    return NextResponse.json({
      message: result.message,
      success: true
    })

  } catch (error) {
    console.error('Chat API Error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
