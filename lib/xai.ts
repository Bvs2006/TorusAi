const XAI_BASE_URL = 'https://api.x.ai/v1'
export const XAI_MODEL = 'grok-4.7'

export async function askGrok(prompt: string, maxTokens = 1000): Promise<string> {
  const apiKey = process.env.XAI_API_KEY
  if (!apiKey) {
    throw new Error('XAI_API_KEY is not configured. Add your xAI API key to the server environment and restart the app.')
  }

  const response = await fetch(`${XAI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: XAI_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: maxTokens,
    }),
  })

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message = data?.error?.message || `xAI API request failed (${response.status})`
    console.error(`[xAI] Request failed (${response.status}):`, message)
    throw new Error(message)
  }

  const content = data?.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content) {
    throw new Error('xAI returned an empty response. Please try again.')
  }
  return content
}
