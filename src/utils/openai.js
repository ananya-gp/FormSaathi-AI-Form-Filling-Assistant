export async function callOpenAI(messages, personalInfo, formFields, filledFields) {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, personalInfo, formFields, filledFields }),
  })

  if (!response.ok) {
    throw new Error('AI request failed')
  }

  return response.json()
}

export async function autoFillWithAI(personalInfo, formFields) {
  const response = await fetch('/api/ai/autofill', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ personalInfo, formFields }),
  })

  if (!response.ok) {
    throw new Error('AI autofill failed')
  }

  return response.json()
}
