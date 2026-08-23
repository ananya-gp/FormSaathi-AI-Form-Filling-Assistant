import { Router } from 'express'

const router = Router()

const hasKey = () => !!process.env.OPENAI_API_KEY

// ---- MOCK RESPONSES ----
const MOCK_RESPONSES = {
  fullName: 'Based on the form context, your full name should be entered exactly as it appears on your Aadhaar card. For example: Rajesh Kumar Sharma.',
  mobileNumber: 'Your mobile number should be a 10-digit Indian number starting with 6, 7, 8, or 9. For example: 9876543210.',
  dateOfBirth: 'Please enter your date of birth in DD/MM/YYYY format. For example: 15/08/1990.',
  address: 'Enter your complete residential address including house number, street, and locality. For example: 42, Gandhi Nagar, Near City Hospital.',
  city: 'Enter the name of your city or town. For example: Jaipur.',
  state: 'Select your state from the dropdown list.',
  panNumber: 'Your PAN number should be in the format: 5 letters + 4 digits + 1 letter. For example: ABCDE1234F.',
  aadhaarNumber: 'Your Aadhaar number is a 12-digit number. For example: 1234 5678 9012.',
  occupation: 'Enter your current occupation or profession. For example: Software Engineer, Teacher, Farmer.',
  pincode: 'Enter your 6-digit PIN code. For example: 110001.',
}

function getMockReply(lastMessage) {
  const msg = lastMessage.toLowerCase()
  for (const [field, reply] of Object.entries(MOCK_RESPONSES)) {
    if (msg.includes(field.toLowerCase()) || msg.includes(field.replace(/([A-Z])/g, ' $1').toLowerCase())) {
      return reply
    }
  }
  if (msg.includes('fill') || msg.includes('help') || msg.includes('what')) {
    return "I can help you fill your form! Tell me which field you need help with — for example, ask about 'full name', 'mobile number', 'PAN number', or 'address'. I'll guide you on the correct format."
  }
  if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey')) {
    return "Hello! I'm FormSaathi AI. Ask me to help fill any form field, or describe what info you need."
  }
  return "I'm here to help you fill the form! Ask me about any field — for example: 'How do I fill my full name?', 'What format for mobile number?', or 'Help with PAN number'."
}

function getMockAutoFill(personalInfo, formFields) {
  const filled = {}
  for (const field of formFields) {
    const key = field.id || field.key
    if (key === 'fullName' && personalInfo.fullName) filled[key] = personalInfo.fullName
    else if (key === 'email' && personalInfo.email) filled[key] = personalInfo.email
    else if (key === 'phone' && personalInfo.phone) filled[key] = personalInfo.phone
    else if (key === 'address' && personalInfo.address) filled[key] = personalInfo.address
    else if (key === 'city' && personalInfo.city) filled[key] = personalInfo.city
    else if (key === 'state' && personalInfo.state) filled[key] = personalInfo.state
    else if (key === 'pincode' && personalInfo.pincode) filled[key] = personalInfo.pincode
    else if (key === 'dob' && personalInfo.dob) filled[key] = personalInfo.dob
    else if (key === 'gender' && personalInfo.gender) filled[key] = personalInfo.gender
    else if (key === 'nationality' && personalInfo.nationality) filled[key] = personalInfo.nationality
    else if (key === 'panNumber' && personalInfo.panNumber) filled[key] = personalInfo.panNumber
    else if (key === 'aadhaarNumber' && personalInfo.aadhaarNumber) filled[key] = personalInfo.aadhaarNumber
    else filled[key] = ''
  }
  return filled
}

// ---- REAL AI ROUTES ----
router.post('/chat', async (req, res) => {
  try {
    const { messages, personalInfo, formFields, filledFields } = req.body

    if (!hasKey()) {
      const lastMsg = messages?.[messages.length - 1]?.content || ''
      return res.json({ reply: getMockReply(lastMsg), filledField: null, mock: true })
    }

    const OpenAI = (await import('openai')).default
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

    const systemPrompt = buildChatSystemPrompt(personalInfo, formFields, filledFields)

    const completion = await client.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: 0.7,
      max_tokens: 500,
    })

    const reply = completion.choices[0].message.content
    const filledField = extractFilledField(reply, formFields)

    res.json({ reply, filledField })
  } catch (error) {
    console.error('Chat error:', error.message)
    res.status(500).json({ error: 'AI service unavailable' })
  }
})

router.post('/autofill', async (req, res) => {
  try {
    const { personalInfo, formFields } = req.body

    if (!hasKey()) {
      return res.json({ filledFields: getMockAutoFill(personalInfo, formFields), mock: true })
    }

    const OpenAI = (await import('openai')).default
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

    const prompt = buildAutoFillPrompt(personalInfo, formFields)

    const completion = await client.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are a form-filling assistant. Return ONLY valid JSON.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 2000,
    })

    const content = completion.choices[0].message.content
    const jsonMatch = content.match(/\{[\s\S]*\}/)

    if (!jsonMatch) {
      throw new Error('Invalid AI response format')
    }

    const filledFields = JSON.parse(jsonMatch[0])
    res.json({ filledFields })
  } catch (error) {
    console.error('Autofill error:', error.message)
    res.status(500).json({ error: 'AI autofill failed' })
  }
})

function buildChatSystemPrompt(personalInfo, formFields, filledFields) {
  const fieldList = formFields.map((f) => `- ${f.label} (${f.type})`).join('\n')
  const filledList = Object.entries(filledFields)
    .map(([id, val]) => {
      const field = formFields.find((f) => f.id === id)
      return field ? `- ${field.label}: ${val}` : ''
    })
    .filter(Boolean)
    .join('\n')

  return `You are FormSaathi, an AI form-filling assistant. Help users fill form fields correctly.

USER'S PERSONAL INFO:
- Name: ${personalInfo.fullName || 'Not provided'}
- Email: ${personalInfo.email || 'Not provided'}
- Phone: ${personalInfo.phone || 'Not provided'}
- DOB: ${personalInfo.dob || 'Not provided'}
- Address: ${personalInfo.address || 'Not provided'}
- City: ${personalInfo.city || 'Not provided'}
- State: ${personalInfo.state || 'Not provided'}
- PIN: ${personalInfo.pincode || 'Not provided'}
- PAN: ${personalInfo.panNumber || 'Not provided'}
- Aadhaar: ${personalInfo.aadhaarNumber || 'Not provided'}
- Nationality: ${personalInfo.nationality || 'Not provided'}
- Gender: ${personalInfo.gender || 'Not provided'}

FORM FIELDS:
${fieldList || 'No fields detected'}

ALREADY FILLED:
${filledList || 'None yet'}

RULES:
- If the user asks about a specific field, provide the appropriate value from their info
- If you provide a value, end your reply with: [FILL:field_label=value]
- Be helpful and explain format requirements (e.g., PAN format, date format)
- If info is missing, tell the user what to provide`
}

function buildAutoFillPrompt(personalInfo, formFields) {
  const fieldsDescription = formFields.map((f) => `"${f.id}": "${f.label}" (${f.type})`).join(',\n')

  return `Fill these form fields using the user's personal info. Return a JSON object mapping field IDs to values.

USER INFO:
${JSON.stringify(personalInfo, null, 2)}

FORM FIELDS:
{
${fieldsDescription}
}

Return ONLY the JSON object with field IDs as keys and filled values. Use empty string for fields you cannot fill.`
}

function extractFilledField(reply, formFields) {
  const match = reply.match(/\[FILL:(.+?)=(.+?)\]/)
  if (!match) return null

  const label = match[1].toLowerCase()
  const value = match[2]

  const field = formFields.find((f) => f.label.toLowerCase().includes(label))
  if (!field) return null

  return { key: field.id, value }
}

export default router
