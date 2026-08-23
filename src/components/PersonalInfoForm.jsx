import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from '../context/FormContext'
import {
  isSpeechRecognitionSupported,
  startRecognition,
  stopSpeaking,
} from '../utils/voiceService'
import { ArrowLeft, ArrowRight, Save, Loader2, Mic, MicOff, Volume2, VolumeX, AlertCircle, X } from 'lucide-react'

const fields = [
  { key: 'fullName', label: 'Full Name', placeholder: 'John Doe' },
  { key: 'email', label: 'Email', placeholder: 'john@example.com', type: 'email' },
  { key: 'phone', label: 'Phone', placeholder: '+91 98765 43210' },
  { key: 'dob', label: 'Date of Birth', type: 'date' },
  { key: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other', 'Prefer not to say'] },
  { key: 'nationality', label: 'Nationality', placeholder: 'Indian' },
  { key: 'address', label: 'Address', placeholder: '123 Main Street' },
  { key: 'city', label: 'City', placeholder: 'Mumbai' },
  { key: 'state', label: 'State', placeholder: 'Maharashtra' },
  { key: 'pincode', label: 'PIN Code', placeholder: '400001' },
  { key: 'panNumber', label: 'PAN Number', placeholder: 'ABCDE1234F' },
  { key: 'aadhaarNumber', label: 'Aadhaar Number', placeholder: '1234 5678 9012' },
]

export default function PersonalInfoForm() {
  const { state, dispatch } = useForm()
  const navigate = useNavigate()
  const [isSaving, setIsSaving] = useState(false)
  const [recordingField, setRecordingField] = useState(null)
  const [interimText, setInterimText] = useState('')
  const [error, setError] = useState('')
  const [speakingField, setSpeakingField] = useState(null)
  const recHandleRef = useRef(null)

  const update = (key, value) => {
    dispatch({ type: 'UPDATE_PERSONAL_INFO', payload: { [key]: value } })
  }

  const handleMicClick = (fieldKey) => {
    if (recordingField === fieldKey) {
      stopRecording()
      return
    }

    if (recHandleRef.current) {
      recHandleRef.current.abort()
      recHandleRef.current = null
    }

    setRecordingField(fieldKey)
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
        dispatch({ type: 'UPDATE_PERSONAL_INFO', payload: { [fieldKey]: text } })
        setRecordingField(null)
        setInterimText('')
        recHandleRef.current = null
      },
      onInterim: (text) => setInterimText(text),
      onError: (msg) => {
        if (msg === 'LANGUAGE_NOT_SUPPORTED') {
          setError('Voice not available for this language. Please type instead.')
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

  const handleSpeakField = (fieldKey, label) => {
    if (speakingField === fieldKey) {
      stopSpeaking()
      setSpeakingField(null)
      return
    }
    stopSpeaking()
    const lang = state.language || 'en'
    const utterance = new SpeechSynthesisUtterance(label)
    utterance.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : lang === 'kn' ? 'kn-IN' : 'en-US'
    utterance.rate = 0.85
    utterance.onstart = () => setSpeakingField(fieldKey)
    utterance.onend = () => setSpeakingField(null)
    utterance.onerror = () => setSpeakingField(null)
    window.speechSynthesis.speak(utterance)
  }

  const autoFill = async () => {
    setIsSaving(true)
    dispatch({ type: 'SET_LOADING', payload: true })

    try {
      const response = await fetch('/api/ai/autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personalInfo: state.personalInfo,
          formFields: state.formFields,
        }),
      })

      if (!response.ok) throw new Error('AI autofill failed')
      const data = await response.json()
      dispatch({ type: 'SET_FILLED_FIELDS', payload: data.filledFields })
      navigate('/filled')
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: err.message })
      navigate('/filled')
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
      setIsSaving(false)
    }
  }

  const filledCount = Object.values(state.personalInfo).filter(Boolean).length

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-1">Personal Information</h2>
        <p className="text-gray-500">Enter your details once — AI will use them to fill any form</p>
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

      {filledCount > 0 && (
        <div className="mb-6 p-4 bg-primary-50 rounded-xl border border-primary-100">
          <p className="text-sm text-primary-700 font-medium">
            {filledCount} of {fields.length} fields filled
          </p>
          <div className="mt-2 h-2 bg-primary-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-500 rounded-full transition-all duration-500"
              style={{ width: `${(filledCount / fields.length) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="space-y-4">
        {fields.map(({ key, label, placeholder, type, options }) => {
          const isThisRecording = recordingField === key
          const isThisSpeaking = speakingField === key

          return (
            <div key={key}>
              <div className="flex items-center justify-between mb-1">
                <label className="label mb-0">{label}</label>
                <button
                  onClick={() => handleSpeakField(key, label)}
                  className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors"
                  title="Read field aloud"
                >
                  {isThisSpeaking ? <VolumeX className="w-4 h-4 text-gray-600" /> : <Volume2 className="w-4 h-4 text-gray-600" />}
                </button>
              </div>
              {type === 'select' ? (
                <div className="flex gap-2">
                  <select
                    value={state.personalInfo[key]}
                    onChange={(e) => update(key, e.target.value)}
                    className="input-field flex-1"
                  >
                    <option value="">Select {label}</option>
                    {options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleMicClick(key)}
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
              ) : (
                <div className="flex gap-2">
                  <input
                    type={type || 'text'}
                    value={state.personalInfo[key]}
                    onChange={(e) => update(key, e.target.value)}
                    placeholder={placeholder}
                    className="input-field flex-1"
                  />
                  <button
                    onClick={() => handleMicClick(key)}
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
              )}
              {isThisRecording && interimText && (
                <p className="mt-1 text-sm text-gray-500 italic">{interimText}</p>
              )}
              {isThisRecording && !interimText && (
                <p className="mt-1 text-sm text-primary-500">Listening... speak now</p>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex gap-3 mt-8">
        <button onClick={() => navigate('/preview')} className="btn-secondary flex-1 flex items-center justify-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button
          onClick={autoFill}
          disabled={isSaving || state.formFields.length === 0}
          className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isSaving ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> AI Filling...</>
          ) : (
            <><Save className="w-4 h-4" /> AI Auto-Fill <ArrowRight className="w-4 h-4" /></>
          )}
        </button>
      </div>
    </div>
  )
}
