const LANG_MAP = {
  en: 'en-US',
  hi: 'hi-IN',
  te: 'te-IN',
  kn: 'kn-IN',
}

// Google Translate TTS language codes (for Audio fallback on user-gesture clicks)
const GOOGLE_TTS_LANG = {
  hi: 'hi',
  te: 'te',
  kn: 'kn',
  en: 'en',
}

const LANG_VOICE_NAMES = {
  hi: ['Hindi', 'हिन्दी', 'Google हिन्दी', 'Microsoft Hindi'],
  te: ['Telugu', 'తెలుగు', 'Google తెలుగు', 'Microsoft Telugu'],
  kn: ['Kannada', 'ಕನ್ನಡ', 'Google ಕನ್ನಡ', 'Microsoft Kannada'],
  en: ['English', 'Google US English', 'Microsoft David', 'Microsoft Zira'],
}

let mediaRecorder = null
let audioChunks = []

let voicesLoaded = false
let _voicesReadyCallback = null

// Track whether the user has interacted (needed for Google TTS Audio fallback)
let _userHasInteracted = false
if (typeof window !== 'undefined') {
  const markInteraction = () => { _userHasInteracted = true }
  window.addEventListener('click', markInteraction, { once: false })
  window.addEventListener('keydown', markInteraction, { once: false })
  window.addEventListener('touchstart', markInteraction, { once: false })
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const loadVoices = () => {
    const voices = window.speechSynthesis.getVoices()
    if (voices.length > 0) {
      voicesLoaded = true
      _voicesReadyCallback?.()
    }
  }
  loadVoices()
  window.speechSynthesis.onvoiceschanged = loadVoices
}

export function onVoicesReady(cb) {
  _voicesReadyCallback = cb
  if (voicesLoaded) cb()
}

export function isSpeechRecognitionSupported() {
  return typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
}

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

// ─── Microphone Permission ──────────────────────────────────────────────────

/**
 * Request microphone permission explicitly before starting recognition.
 * Returns true if permission granted, false if denied.
 */
export async function requestMicPermission() {
  try {
    if (navigator.permissions) {
      const status = await navigator.permissions.query({ name: 'microphone' })
      if (status.state === 'denied') return false
      if (status.state === 'granted') return true
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    stream.getTracks().forEach(t => t.stop())
    return true
  } catch {
    return false
  }
}

// ─── Speech Recognition (STT) ───────────────────────────────────────────────

export function startRecognition(lang, { onResult, onInterim, onError, onEnd }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRecognition) {
    onError?.('Speech recognition is not supported in this browser.')
    return null
  }

  const rec = new SpeechRecognition()
  rec.lang = LANG_MAP[lang] || 'en-US'
  rec.continuous = false       // single-shot: more reliable across browsers
  rec.interimResults = true
  rec.maxAlternatives = 1

  let finalTranscript = ''
  let resultReceived = false
  let ended = false

  rec.onresult = (event) => {
    let interim = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript
      if (event.results[i].isFinal) {
        finalTranscript += transcript
        resultReceived = true
      } else {
        interim += transcript
        onInterim?.(interim)
      }
    }
    if (resultReceived) {
      onResult?.(finalTranscript.trim())
    }
  }

  rec.onerror = (event) => {
    if (ended) return
    if (event.error === 'no-speech') {
      if (!resultReceived) onError?.('No speech detected. Tap mic and try again.')
      return
    }
    if (event.error === 'not-allowed') {
      onError?.('Microphone permission denied. Please allow microphone access in your browser settings.')
      return
    }
    if (event.error === 'language-not-supported') {
      onError?.('LANGUAGE_NOT_SUPPORTED')
      return
    }
    if (event.error === 'aborted') return
    onError?.(`Speech recognition error: ${event.error}`)
  }

  rec.onend = () => {
    ended = true
    if (!resultReceived) {
      onEnd?.()
    }
  }

  try {
    rec.start()
  } catch (e) {
    onError?.('Failed to start speech recognition.')
    return null
  }

  return {
    recognition: rec,
    stop: () => {
      ended = true
      try { rec.stop() } catch (e) { /* ignore */ }
    },
    abort: () => {
      ended = true
      try { rec.abort() } catch (e) { /* ignore */ }
    },
  }
}

export function stopRecognition(recHandle) {
  if (recHandle?.stop) {
    recHandle.stop()
  }
}

// ─── Whisper Transcription ───────────────────────────────────────────────────

export async function transcribeWithWhisper(audioBlob, lang) {
  const formData = new FormData()
  formData.append('audio', audioBlob, 'recording.webm')
  formData.append('lang', lang)

  const response = await fetch('/api/voice/transcribe', {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.error || 'Transcription failed')
  }

  return response.json()
}

export async function translateToEnglish(text, sourceLang) {
  if (sourceLang === 'en') return text

  const response = await fetch('/api/voice/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, sourceLang }),
  })

  if (!response.ok) return text
  const data = await response.json()
  return data.translation || text
}

// ─── Text-to-Speech (TTS) ────────────────────────────────────────────────────

let _speakingStateCallback = null
let _currentAudio = null
let _googleTTSFallbackPending = null  // { text, lang } — queued for when user clicks

export function onSpeakingStateChange(cb) {
  _speakingStateCallback = cb
}

/**
 * Find a named voice for the language.
 * Only used to pick the best available native voice — NOT required for speech to work.
 */
function findNativeVoice(lang) {
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null

  const targetLang = LANG_MAP[lang] || 'en-US'
  const langCode = targetLang.split('-')[0]

  let voice = voices.find(v => v.lang === targetLang)
  if (!voice) voice = voices.find(v => v.lang === langCode)
  if (!voice && LANG_VOICE_NAMES[lang]) {
    voice = voices.find(v => LANG_VOICE_NAMES[lang].some(name => v.name.includes(name)))
  }
  if (!voice) voice = voices.find(v => v.lang.startsWith(langCode))
  return voice || null
}

/**
 * Speak using Google Translate TTS Audio element.
 * ⚠️ Only works when called from a user gesture (click/tap) due to browser autoplay policy.
 * For auto-speak (page load / step change), use speechSynthesis instead.
 */
function speakWithGoogleTTS(text, lang) {
  const tl = GOOGLE_TTS_LANG[lang] || 'en'
  const MAX_CHARS = 190
  const chunks = []
  let remaining = text

  while (remaining.length > 0) {
    if (remaining.length <= MAX_CHARS) { chunks.push(remaining); break }
    let splitAt = remaining.lastIndexOf(' ', MAX_CHARS)
    if (splitAt === -1) splitAt = MAX_CHARS
    chunks.push(remaining.slice(0, splitAt))
    remaining = remaining.slice(splitAt).trim()
  }

  let chunkIndex = 0

  const playNext = () => {
    if (chunkIndex >= chunks.length) {
      _speakingStateCallback?.(false)
      _currentAudio = null
      return
    }
    const chunk = chunks[chunkIndex++]
    // Use client=tw-ob which is more stable than gtx
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${tl}&client=tw-ob`
    const audio = new Audio(url)
    _currentAudio = audio
    audio.volume = 1
    audio.crossOrigin = 'anonymous'
    audio.onended = playNext
    audio.onerror = () => {
      _speakingStateCallback?.(false)
      _currentAudio = null
    }
    audio.play().catch((e) => {
      // Autoplay blocked — this can happen for auto-speak; silently ignore
      console.warn('[FormSaathi TTS] Google TTS autoplay blocked:', e.message)
      _speakingStateCallback?.(false)
      _currentAudio = null
    })
  }

  _speakingStateCallback?.(true)
  playNext()
}

/**
 * Main speak function.
 *
 * Strategy:
 * 1. Always try window.speechSynthesis.speak() — Chrome handles Indian language
 *    TTS via its built-in Google online engine even if getVoices() is empty.
 *    Setting utterance.lang = 'kn-IN' / 'te-IN' / 'hi-IN' is enough.
 * 2. If speechSynthesis produces an error AND the call came from a user gesture,
 *    fall back to Google Translate TTS Audio element.
 * 3. If speechSynthesis is unavailable at all, try Google TTS directly.
 */
export function speak(text, lang, fromUserGesture = false) {
  if (!text) return false
  stopSpeaking()

  if (!isSpeechSynthesisSupported()) {
    // No speechSynthesis — try Google TTS (only works on user gesture)
    if (fromUserGesture || _userHasInteracted) {
      speakWithGoogleTTS(text, lang)
    }
    return true
  }

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = LANG_MAP[lang] || 'en-US'
  utterance.rate = 0.85
  utterance.pitch = 1
  utterance.volume = 1

  // Assign a matching named voice if one is loaded — improves quality
  // but is NOT required; Chrome will pick the right voice from lang alone
  const namedVoice = findNativeVoice(lang)
  if (namedVoice) utterance.voice = namedVoice

  utterance.onstart = () => _speakingStateCallback?.(true)
  utterance.onend = () => _speakingStateCallback?.(false)
  utterance.onerror = (e) => {
    _speakingStateCallback?.(false)
    // If native TTS errored and this was a user gesture, try Google TTS
    if ((fromUserGesture || _userHasInteracted) && lang !== 'en') {
      console.warn('[FormSaathi TTS] speechSynthesis error, falling back to Google TTS:', e.error)
      speakWithGoogleTTS(text, lang)
    }
  }

  // Chrome workaround: speechSynthesis can get stuck on long text.
  // Cancel any existing speech before starting new.
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
  return true
}

export function stopSpeaking() {
  if (_currentAudio) {
    _currentAudio.pause()
    _currentAudio.src = ''
    _currentAudio = null
    _speakingStateCallback?.(false)
  }
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel()
  }
  _speakingStateCallback?.(false)
}

export function isSpeaking() {
  if (_currentAudio && !_currentAudio.paused) return true
  if (!isSpeechSynthesisSupported()) return false
  return window.speechSynthesis.speaking
}

export function getAvailableVoices() {
  if (!isSpeechSynthesisSupported()) return []
  return window.speechSynthesis.getVoices()
}

/**
 * Indian languages always report voice as available because:
 * - Chrome handles kn-IN / te-IN / hi-IN internally via its online TTS engine
 * - Google TTS Audio is a fallback for user-gesture clicks
 */
export function hasVoiceForLang(lang) {
  const voices = getAvailableVoices()
  if (!voices.length) return false
  if (lang === 'en') {
    const targetLang = 'en-US'
    const langCode = targetLang.split('-')[0]
    return voices.some(v =>
      v.lang === targetLang ||
      v.lang === langCode ||
      v.lang.startsWith(langCode)
    )
  }
  // For Indian languages, actually check if voices are available
  const targetLang = LANG_MAP[lang] || 'en-US'
  const langCode = targetLang.split('-')[0]
  return voices.some(v =>
    v.lang === targetLang ||
    v.lang === langCode ||
    v.lang.startsWith(langCode) ||
    (LANG_VOICE_NAMES[lang] && LANG_VOICE_NAMES[lang].some(name => v.name.includes(name)))
  )
}

// ─── Audio Recording ─────────────────────────────────────────────────────────

export function startRecordingAudio() {
  return new Promise((resolve, reject) => {
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        audioChunks = []
        mediaRecorder = new MediaRecorder(stream, {
          mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : 'audio/webm'
        })
        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunks.push(e.data)
        }
        mediaRecorder.onstop = () => {
          const blob = new Blob(audioChunks, { type: 'audio/webm' })
          stream.getTracks().forEach(t => t.stop())
          resolve(blob)
        }
        mediaRecorder.start()
      })
      .catch(reject)
  })
}

export function stopRecordingAudio() {
  return new Promise((resolve) => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunks, { type: 'audio/webm' })
        resolve(blob)
      }
      mediaRecorder.stop()
    } else {
      resolve(null)
    }
  })
}
