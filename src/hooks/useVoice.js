import { useState, useCallback, useRef, useEffect } from 'react'
import {
  isSpeechRecognitionSupported,
  startRecognition,
  stopRecognition,
  transcribeWithWhisper,
  translateToEnglish,
  speak,
  stopSpeaking,
  onSpeakingStateChange,
  startRecordingAudio,
  hasVoiceForLang,
  onVoicesReady,
  requestMicPermission,
} from '../utils/voiceService'

export default function useVoice(lang = 'en') {
  const [isRecording, setIsRecording] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [interimText, setInterimText] = useState('')
  const [error, setError] = useState('')
  const [isSupported, setIsSupported] = useState(true)
  const [voiceAvailable, setVoiceAvailable] = useState(true)
  const recHandleRef = useRef(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    onSpeakingStateChange((speaking) => {
      if (mountedRef.current) setIsSpeaking(speaking)
    })
    const checkVoice = () => {
      if (mountedRef.current) {
        setVoiceAvailable(hasVoiceForLang(lang))
      }
    }
    onVoicesReady(checkVoice)
    checkVoice()
    return () => {
      mountedRef.current = false
      if (recHandleRef.current) {
        recHandleRef.current.abort()
        recHandleRef.current = null
      }
    }
  }, [lang])

  const resetError = useCallback(() => setError(''), [])

  const startListening = useCallback(async (onTranscript) => {
    setError('')
    setInterimText('')
    stopSpeaking()

    if (!isSpeechRecognitionSupported()) {
      setIsSupported(false)
      setError('Speech recognition is not supported in this browser. Please use Chrome or Edge.')
      return
    }

    // ── Pre-flight mic permission check ──────────────────────────────────────
    // This ensures the browser shows the permission dialog before we start
    // recognition, avoiding a silent failure on first use.
    const hasPermission = await requestMicPermission()
    if (!mountedRef.current) return

    if (!hasPermission) {
      setError('Microphone permission denied. Please allow microphone access in your browser settings.')
      return
    }

    setIsRecording(true)

    const recHandle = startRecognition(lang, {
      onResult: async (text) => {
        if (!mountedRef.current) return
        setInterimText('')
        const translated = await translateToEnglish(text, lang)
        if (mountedRef.current) {
          onTranscript?.(translated)
          setIsRecording(false)
          recHandleRef.current = null
        }
      },
      onInterim: (text) => {
        if (mountedRef.current) setInterimText(text)
      },
      onError: async (errMsg) => {
        if (!mountedRef.current) return

        // Language not supported by Web Speech API → fall back to Whisper
        if (errMsg === 'LANGUAGE_NOT_SUPPORTED') {
          setInterimText('')
          try {
            setIsRecording(true)
            const blob = await startRecordingAudio()
            if (!mountedRef.current) return

            const result = await transcribeWithWhisper(blob, lang)
            if (mountedRef.current && result.text) {
              const translated = await translateToEnglish(result.text, lang)
              onTranscript?.(translated)
            }
          } catch (whisperErr) {
            if (mountedRef.current) {
              setError(`Voice input failed: ${whisperErr.message}`)
            }
          } finally {
            if (mountedRef.current) {
              setIsRecording(false)
              recHandleRef.current = null
            }
          }
          return
        }

        // Microphone denied at recognition level (shouldn't happen after pre-check,
        // but handle defensively)
        if (errMsg.includes('permission denied') || errMsg.includes('not-allowed')) {
          if (mountedRef.current) {
            setError('Microphone permission denied. Please allow microphone access in your browser settings.')
            setIsRecording(false)
            recHandleRef.current = null
          }
          return
        }

        if (mountedRef.current) {
          setError(errMsg)
          setIsRecording(false)
          recHandleRef.current = null
        }
      },
      onEnd: () => {
        if (mountedRef.current) {
          setIsRecording(false)
          setInterimText('')
          recHandleRef.current = null
        }
      },
    })

    recHandleRef.current = recHandle

    if (!recHandle) {
      setIsRecording(false)
      setError('Failed to start speech recognition.')
    }
  }, [lang])

  const stopListening = useCallback(() => {
    if (recHandleRef.current) {
      recHandleRef.current.stop()
      recHandleRef.current = null
    }
    setIsRecording(false)
    setInterimText('')
  }, [])

  const speakQuestion = useCallback((text, fromUserGesture = false) => {
    speak(text, lang, fromUserGesture)
  }, [lang])

  const stopSpeakingQuestion = useCallback(() => {
    stopSpeaking()
  }, [])

  return {
    isRecording,
    isSpeaking,
    interimText,
    error,
    isSupported,
    voiceAvailable,
    startListening,
    stopListening,
    speakQuestion,
    stopSpeakingQuestion,
    resetError,
  }
}
