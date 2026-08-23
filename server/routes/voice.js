import { Router } from 'express'
import multer from 'multer'

const router = Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } })

const hasKey = () => !!process.env.OPENAI_API_KEY

const LANG_NAMES = {
  en: 'English',
  hi: 'Hindi',
  te: 'Telugu',
  kn: 'Kannada',
}

router.post('/transcribe', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' })
    }

    if (!hasKey()) {
      return res.json({
        text: '[Mock transcription — add OPENAI_API_KEY to .env for real speech recognition]',
        lang: req.body.lang || 'en',
        mock: true,
      })
    }

    const OpenAI = (await import('openai')).default
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

    const lang = req.body.lang || 'en'
    const langName = LANG_NAMES[lang] || 'English'

    const file = new File([req.file.buffer], 'recording.webm', { type: req.file.mimetype })

    const transcription = await openai.audio.transcriptions.create({
      model: 'whisper-1',
      file,
      language: lang === 'en' ? undefined : lang,
      prompt: `This is a ${langName} language response for a bank KYC form.`,
    })

    res.json({ text: transcription.text, lang })
  } catch (error) {
    console.error('Transcription error:', error.message)
    res.status(500).json({ error: 'Transcription failed: ' + error.message })
  }
})

router.post('/translate', async (req, res) => {
  try {
    const { text, sourceLang } = req.body

    if (!text) {
      return res.status(400).json({ error: 'No text provided' })
    }

    if (sourceLang === 'en' || !hasKey()) {
      return res.json({ translation: text, mock: !hasKey() })
    }

    const OpenAI = (await import('openai')).default
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

    const langName = LANG_NAMES[sourceLang] || sourceLang

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: `You are a translator. Translate the following ${langName} text to English. Return ONLY the translated text, nothing else. Preserve names, numbers, and addresses exactly. Do not add explanations.`,
        },
        { role: 'user', content: text },
      ],
      temperature: 0.1,
      max_tokens: 200,
    })

    const translation = completion.choices[0].message.content.trim()
    res.json({ translation, sourceLang })
  } catch (error) {
    console.error('Translation error:', error.message)
    res.json({ translation: req.body.text })
  }
})

export default router
