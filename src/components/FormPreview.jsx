import { useState, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from '../context/FormContext'
import {
  isSpeechRecognitionSupported,
  startRecognition,
  stopSpeaking,
} from '../utils/voiceService'
import { ArrowLeft, ArrowRight, Mic, MicOff, Volume2, VolumeX, AlertCircle, X } from 'lucide-react'

export default function FormPreview() {
  const { state } = useForm()
  const navigate = useNavigate()

  const [fieldValues, setFieldValues] = useState({})
  const [recordingField, setRecordingField] = useState(null)
  const [interimText, setInterimText] = useState('')
  const [error, setError] = useState('')
  const [speakingField, setSpeakingField] = useState(null)
  const recHandleRef = useRef(null)
  const mountedRef = useRef(true)

  if (state.formFields.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500 mb-4">No form uploaded yet.</p>
        <button onClick={() => navigate('/')} className="btn-primary">
          Upload a Form
        </button>
      </div>
    )
  }

  const handleMicClick = (fieldId) => {
    if (recordingField === fieldId) {
      stopRecording()
      return
    }

    if (recHandleRef.current) {
      recHandleRef.current.abort()
      recHandleRef.current = null
    }

    setRecordingField(fieldId)
    setInterimText('')
    setError('')
    stopSpeaking()

    if (!isSpeechRecognitionSupported()) {
      setError('Speech recognition is not supported. Use Chrome or Edge.')
      setRecordingField(null)
      return
    }

    const lang = state.language || 'en'
    const recHandle = startRecognition(lang, {
      onResult: (text) => {
        if (!mountedRef.current) return
        setFieldValues((prev) => ({ ...prev, [fieldId]: text }))
        setRecordingField(null)
        setInterimText('')
        recHandleRef.current = null
      },
      onInterim: (text) => {
        if (mountedRef.current) setInterimText(text)
      },
      onError: (msg) => {
        if (!mountedRef.current) return
        if (msg === 'LANGUAGE_NOT_SUPPORTED') {
          setError('Voice not available for this language. Please type instead.')
        } else if (msg === 'No speech detected. Tap mic and try again.') {
          setError(msg)
        } else if (msg.includes('permission')) {
          setError(msg)
        } else {
          setError('Voice error. Please type instead.')
        }
        setRecordingField(null)
        setInterimText('')
        recHandleRef.current = null
      },
      onEnd: () => {
        if (!mountedRef.current) return
        setRecordingField(null)
        setInterimText('')
        recHandleRef.current = null
      },
    })

    recHandleRef.current = recHandle
    if (!recHandle) {
      setError('Failed to start speech recognition.')
      setRecordingField(null)
    }
  }

  const stopRecording = () => {
    if (recHandleRef.current) {
      recHandleRef.current.stop()
      recHandleRef.current = null
    }
    setRecordingField(null)
    setInterimText('')
  }

  const handleSpeakField = (fieldId, label) => {
    if (speakingField === fieldId) {
      stopSpeaking()
      setSpeakingField(null)
      return
    }
    stopSpeaking()
    const lang = state.language || 'en'
    const utterance = new SpeechSynthesisUtterance(label)
    utterance.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : lang === 'kn' ? 'kn-IN' : 'en-US'
    utterance.rate = 0.85
    utterance.onstart = () => setSpeakingField(fieldId)
    utterance.onend = () => setSpeakingField(null)
    utterance.onerror = () => setSpeakingField(null)
    window.speechSynthesis.speak(utterance)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-1">Form Preview</h2>
          <p className="text-gray-500">{state.fileName} — {state.formFields.length} fields detected</p>
        </div>
      </div>

{error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
          <button onClick={resetError} className="ml-auto text-red-500 hover:text-red-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {language !== 'en' && !voiceAvailable && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0" />
          <p className="text-sm text-amber-700">
            Indian language voice not available — English will be used for TTS. <br />
            To enable Telugu/Hindi/Kannada voices: <a href="https://support.microsoft.com/en-us/windows/add-or-change-voices-for-text-to-speech-9b06f168-97a3-4f9c-92e2-7a23c7a8b8c8" target="_blank" className="underline text-amber-600 hover:text-amber-700">Install Indian language voice packs in Windows Settings</a>
          </p>
        </div>
      )}

      <div className="space-y-4">
        {state.formFields.map((field) => {
          const isThisRecording = recordingField === field.id
          const isThisSpeaking = speakingField === field.id

          return (
            <div key={field.id} className="card">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <label className="label mb-0">{field.label}</label>
                  {field.required && (
                    <span className="text-xs text-red-500 font-medium">Required</span>
                  )}
                </div>
                <button
                  onClick={() => handleSpeakField(field.id, field.label)}
                  className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors"
                  title="Read field aloud"
                >
                  {isThisSpeaking ? <VolumeX className="w-4 h-4 text-gray-600" /> : <Volume2 className="w-4 h-4 text-gray-600" />}
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type={field.type === 'date' ? 'date' : 'text'}
                  value={fieldValues[field.id] || ''}
                  onChange={(e) => setFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
                  placeholder={`Enter ${field.label}`}
                  className="input-field flex-1"
                />
                <button
                  onClick={() => handleMicClick(field.id)}
                  className={`px-3 py-2 rounded-xl transition-all ${
                    isThisRecording
                      ? 'bg-red-500 text-white animate-pulse shadow-lg shadow-red-200'
                      : 'bg-primary-50 text-primary-600 hover:bg-primary-100'
                  }`}
                  title={isThisRecording ? 'Stop recording' : 'Tap to speak'}
                >
                  {isThisRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
              </div>
              {isThisRecording && interimText && (
                <p className="mt-2 text-sm text-gray-500 italic">{interimText}</p>
              )}
              {isThisRecording && !interimText && (
                <p className="mt-2 text-sm text-primary-500">Listening... speak now</p>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex gap-3 mt-8">
        <button onClick={() => navigate('/')} className="btn-secondary flex-1 flex items-center justify-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={() => navigate('/personal-info')} className="btn-primary flex-1 flex items-center justify-center gap-2">
          Auto-Fill <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
