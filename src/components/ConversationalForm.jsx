import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from '../context/FormContext'
import {
  Mic, MicOff, ArrowRight, ArrowLeft, CheckCircle2, Edit3,
  MessageCircle, RotateCcw, FileCheck, Volume2, VolumeX, Loader2,
  CircleCheck, AlertCircle, Printer, Download, Sparkles, Building2,
  Globe, Shield, ChevronRight, User, Check
} from 'lucide-react'
import {
  BANK_FORMS, getFormById, getFormTitle, getQuestionText,
  getPlaceholderText, getHintText, getValidationMsg
} from '../data/bankForms'
import useVoice from '../hooks/useVoice'
import useTranslation from '../i18n/useTranslation'
import { isSpeechSynthesisSupported, speak as speakTTS } from '../utils/voiceService'

const LANGUAGES = [
  { code: 'te', label: 'Telugu', native: 'తెలుగు', flag: '🇮🇳' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', flag: '🇮🇳' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'en', label: 'English', native: 'English', flag: '🇬🇧' },
]

export default function ConversationalForm() {
  const navigate = useNavigate()
  const { state, dispatch } = useForm()
  const { t, lang } = useTranslation()
  const voice = useVoice(lang)

  // Retrieve the active form definition (Account Opening, KYC, Re-KYC, etc.)
  const activeForm = getFormById(state.selectedFormId || 'account_opening')
  const questions = activeForm.questions
  const TOTAL = questions.length

  const answers = state.kycAnswers || {}
  const step = Math.min(state.kycStep || 0, TOTAL - 1)
  const mode = state.kycMode || 'question'
  const pendingAnswer = state.kycPendingAnswer || ''

  const currentQ = questions[step] || questions[0]
  const Icon = currentQ.icon || Building2
  const progress = Math.round(((step + 1) / TOTAL) * 100)
  const answeredCount = Object.keys(answers).filter((k) => answers[k] && String(answers[k]).trim()).length

  const questionText = getQuestionText(currentQ, lang)
  const placeholderText = getPlaceholderText(currentQ, lang)
  const hintText = getHintText(currentQ, lang)

  const [error, setError] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [isReadingAll, setIsReadingAll] = useState(false)
  const printRef = useRef(null)

  // ─── Answer Handling ───────────────────────────────────────────────────────

  const submitAnswer = useCallback((value) => {
    voice.stopListening()
    voice.stopSpeakingQuestion()
    if (!value || !String(value).trim()) {
      setError(t('conv_requiredField') || 'Please provide an answer.')
      return
    }
    if (currentQ.validate && !currentQ.validate(value)) {
      setError(getValidationMsg(currentQ, lang))
      return
    }
    setError('')
    dispatch({ type: 'SET_KYC_PENDING_ANSWER', payload: String(value).trim() })
    dispatch({ type: 'SET_KYC_MODE', payload: 'confirm' })
  }, [voice, currentQ, lang, t, dispatch])

  const confirmYes = () => {
    dispatch({ type: 'CONFIRM_KYC_ANSWER', payload: { key: currentQ.key, value: pendingAnswer } })
    if (step < TOTAL - 1) {
      dispatch({ type: 'SET_KYC_STEP', payload: step + 1 })
    } else {
      dispatch({ type: 'SET_KYC_MODE', payload: 'review' })
    }
    setIsEditing(false)
  }

  const confirmEdit = () => {
    dispatch({ type: 'SET_KYC_ANSWER', payload: { key: currentQ.key, value: pendingAnswer } })
    dispatch({ type: 'SET_KYC_MODE', payload: 'question' })
    setIsEditing(true)
  }

  const confirmSpeakAgain = () => {
    dispatch({ type: 'SET_KYC_MODE', payload: 'question' })
    setIsEditing(false)
    setTimeout(() => {
      voice.startListening((transcript) => submitAnswer(transcript))
    }, 300)
  }

  const handleMic = () => {
    voice.stopSpeakingQuestion()
    if (voice.isRecording) {
      voice.stopListening()
    } else {
      voice.startListening((transcript) => submitAnswer(transcript))
    }
  }

  const handleSpeakQuestion = () => {
    if (voice.isSpeaking) {
      voice.stopSpeakingQuestion()
    } else {
      voice.speakQuestion(questionText, true) // true = user gesture
    }
  }

  const handleNext = () => {
    voice.stopListening()
    voice.stopSpeakingQuestion()
    submitAnswer(answers[currentQ.key])
  }

  const goBack = () => {
    voice.stopListening()
    voice.stopSpeakingQuestion()
    setIsEditing(false)
    if (step > 0) {
      dispatch({ type: 'SET_KYC_STEP', payload: step - 1 })
      setError('')
    }
  }

  const goToStep = (idx) => {
    voice.stopListening()
    voice.stopSpeakingQuestion()
    setIsEditing(false)
    dispatch({ type: 'SET_KYC_STEP', payload: idx })
    dispatch({ type: 'SET_KYC_MODE', payload: 'question' })
    setError('')
  }

  const handleSubmit = () => {
    voice.stopSpeakingQuestion()
    dispatch({ type: 'SAVE_TO_HISTORY' })
    dispatch({ type: 'SET_KYC_MODE', payload: 'done' })
  }

  const handleReset = () => {
    voice.stopListening()
    voice.stopSpeakingQuestion()
    setIsEditing(false)
    dispatch({ type: 'RESET_KYC' })
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleNext()
    }
  }

  const handlePrint = () => {
    window.print()
  }

  // Auto-speak question on step change
  useEffect(() => {
    setError('')
    voice.resetError()
    setIsEditing(false)
    if (mode === 'question') {
      const timer = setTimeout(() => voice.speakQuestion(questionText, false), 400)
      return () => clearTimeout(timer)
    }
  }, [step, mode, state.selectedFormId])

  useEffect(() => {
    if (voice.error) setError(voice.error)
  }, [voice.error])

  useEffect(() => {
    if (mode === 'confirm' && pendingAnswer) {
      const timer = setTimeout(() => {
        voice.speakQuestion(`${t('conv_youSaid') || 'You said.'} ${pendingAnswer}. ${t('conv_confirmPrompt') || 'Did I get that right?'}`)
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [mode, pendingAnswer])

  // ─── 1. DONE / COMPLETION SCREEN ───────────────────────────────────────────
  if (mode === 'done') {
    return (
      <div className="max-w-4xl mx-auto pb-16">
        <div className="bg-white border border-gray-200 rounded-3xl p-8 sm:p-12 text-center shadow-lg relative overflow-hidden">
          {/* Top celebration icon */}
          <div className="w-24 h-24 bg-gradient-to-tr from-emerald-500 to-green-400 text-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-md animate-bounce">
            <CheckCircle2 className="w-14 h-14" />
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-2">
            {t('conv_doneTitle') || "🎉 You're all done!"}
          </h2>
          <p className="text-gray-600 text-lg mb-6">
            {t('conv_doneSubtitle') || 'Your application form is 100% complete.'}
          </p>

          {/* 100% Progress Bar */}
          <div className="max-w-md mx-auto mb-8">
            <div className="flex justify-between text-xs font-bold text-gray-600 mb-1.5">
              <span>{getFormTitle(activeForm, lang)}</span>
              <span className="text-emerald-700">100% Complete</span>
            </div>
            <div className="w-full h-3 bg-emerald-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-full w-full transition-all duration-1000" />
            </div>
          </div>

          {/* Saathi Friendly Message */}
          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-5 max-w-lg mx-auto mb-8 flex items-center gap-4 text-left">
            <span className="text-4xl flex-shrink-0">🤝</span>
            <div>
              <p className="font-bold text-amber-900 text-sm">FormSaathi Assistant</p>
              <p className="text-amber-800 text-xs sm:text-sm mt-0.5">
                "{t('saathi_complete') || 'You did it! FormSaathi was with you every step of the way. 🤝'}"
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={handlePrint}
              className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md flex items-center gap-2 transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>{t('btn_print') || 'Print / Save Form'}</span>
            </button>

            <button
              onClick={() => dispatch({ type: 'SET_KYC_MODE', payload: 'review' })}
              className="px-6 py-3.5 bg-white border-2 border-gray-200 hover:border-gray-400 text-gray-800 rounded-xl font-bold text-sm transition-all"
            >
              <FileCheck className="w-4 h-4 inline mr-1.5" />
              <span>Review Form</span>
            </button>

            <button
              onClick={() => { handleReset(); navigate('/bank-forms') }}
              className="px-6 py-3.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-sm shadow-sm flex items-center gap-2 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t('btn_startNew') || 'Start Another Form'}</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ─── 2. REVIEW SCREEN ──────────────────────────────────────────────────────
  if (mode === 'review') {
    return (
      <div className="max-w-4xl mx-auto pb-16">
        <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 shadow-sm">
          {/* Header */}
          <div className="flex items-center justify-between pb-6 border-b border-gray-100 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <FileCheck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                  {t('conv_reviewTitle') || 'Review Your Application Form'}
                </h2>
                <p className="text-xs sm:text-sm text-gray-500">
                  {getFormTitle(activeForm, lang)} • {answeredCount} of {TOTAL} fields completed
                </p>
              </div>
            </div>

            <button
              onClick={handlePrint}
              className="hidden sm:flex items-center gap-1.5 text-xs font-bold px-4 py-2 border border-gray-200 hover:bg-gray-50 rounded-xl text-gray-700"
            >
              <Printer className="w-4 h-4" /> Print Form
            </button>
          </div>

          {/* Form Fields Summary Table */}
          <div className="space-y-3 mb-8">
            {questions.map((question, i) => {
              const val = answers[question.key]
              const qText = getQuestionText(question, lang)
              return (
                <div
                  key={question.key}
                  className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-gray-50 hover:bg-amber-50/50 border border-gray-100 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-bold text-gray-400">#{i + 1}</span>
                      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        {question.englishLabel || question.key}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-gray-800 mb-1">{qText}</p>
                    <p className="text-sm sm:text-base font-bold text-gray-900">
                      {val || <span className="text-gray-400 italic">{t('review_notProvided')}</span>}
                    </p>
                  </div>
                  <button
                    onClick={() => goToStep(i)}
                    className="p-2 text-gray-400 hover:text-amber-700 hover:bg-amber-100 rounded-xl transition-all"
                    title={t('btn_edit') || 'Edit'}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>
              )
            })}
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-gray-100">
            <button
              onClick={() => { dispatch({ type: 'SET_KYC_MODE', payload: 'question' }) }}
              className="px-5 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 font-bold text-xs sm:text-sm text-gray-700 flex items-center gap-2"
            >
              <Edit3 className="w-4 h-4" />
              <span>Back to Voice Editing</span>
            </button>

            <button
              onClick={handleSubmit}
              className="px-6 py-3.5 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white rounded-xl font-bold text-sm shadow-md flex items-center gap-2 transition-all active:scale-95"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{t('btn_submit') || 'Submit Application (Demo)'}</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ─── 3. SPLIT SCREEN: CONVERSATION (LEFT) + LIVE ENGLISH FORM (RIGHT) ──────
  return (
    <div className="max-w-6xl mx-auto pb-16">
      {/* ── Top Bar: Form Title, Language & Progress ──────────────────────── */}
      <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${activeForm.badgeColor} text-white flex items-center justify-center flex-shrink-0 shadow-sm`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-extrabold text-gray-900 text-base sm:text-lg leading-snug">
              {getFormTitle(activeForm, lang)}
            </h1>
            <p className="text-xs text-gray-500">
              {t('conv_progress', { current: step + 1, total: TOTAL })} • {progress}% complete
            </p>
          </div>
        </div>

        {/* Right Language Quick Switcher Pill */}
        <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl">
          {LANGUAGES.map(({ code, native, flag }) => (
            <button
              key={code}
              onClick={() => dispatch({ type: 'SET_LANGUAGE', payload: code })}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                lang === code
                  ? 'bg-white text-amber-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <span>{flag}</span>
              <span>{native}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Animated Progress Bar ─────────────────────────────────────────── */}
      <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden mb-6">
        <div
          className="bg-gradient-to-r from-amber-500 to-yellow-500 h-full rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* ── Side-by-Side Split View Grid ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── LEFT COLUMN (7 COLS): CONVERSATIONAL VOICE ASSISTANT ──────── */}
        <div className="lg:col-span-7 space-y-6">
          {/* Saathi Speech Bubble & Guide */}
          <div className="bg-white border-2 border-amber-200/80 rounded-3xl p-6 sm:p-8 shadow-md relative">
            {/* Saathi Header Tag */}
            <div className="flex items-center justify-between mb-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-extrabold">
                <span>🤝</span> FormSaathi Assistant
              </div>
              <div className="text-xs font-semibold text-gray-400">
                Step {step + 1} of {TOTAL}
              </div>
            </div>

            {/* ── MODE: CONFIRMATION PROMPT ─────────────────────────────── */}
            {mode === 'confirm' ? (
              <div className="text-center py-4">
                <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CircleCheck className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">
                  {currentQ.englishLabel}
                </p>
                <p className="text-sm text-gray-600 mb-3">{questionText}</p>

                <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 my-4 max-w-md mx-auto">
                  <p className="text-xs font-bold text-amber-800 mb-1">{t('conv_youSaid') || 'You said:'}</p>
                  <p className="text-lg font-extrabold text-amber-950 break-words">
                    "{pendingAnswer}"
                  </p>
                </div>

                <p className="text-sm font-bold text-gray-700 mb-6">
                  {t('conv_confirmPrompt') || 'Did I get that right?'}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={confirmYes}
                    className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-extrabold text-sm shadow-md flex items-center gap-2 transition-all active:scale-95"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>{t('conv_yesContinue') || 'Yes, continue'}</span>
                  </button>
                  <button
                    onClick={confirmEdit}
                    className="px-4 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-bold text-xs sm:text-sm transition-all"
                  >
                    <Edit3 className="w-4 h-4 inline mr-1" />
                    <span>{t('conv_editAnswer') || 'Edit'}</span>
                  </button>
                  <button
                    onClick={confirmSpeakAgain}
                    className="px-4 py-3.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-xl font-bold text-xs sm:text-sm transition-all"
                  >
                    <Mic className="w-4 h-4 inline mr-1" />
                    <span>{t('conv_speakAgain') || 'Speak again'}</span>
                  </button>
                </div>
              </div>
            ) : (
              /* ── MODE: QUESTION SCREEN ────────────────────────────────── */
              <div>
                {/* Question Text in Native Language */}
                <div className="mb-6">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-snug mb-2">
                    {questionText}
                  </h2>
                  {hintText && (
                    <p className="text-xs sm:text-sm text-gray-500 flex items-center gap-1.5">
                      <span className="text-amber-500">💡</span> {hintText}
                    </p>
                  )}
                </div>

                {/* TTS Audio Button */}
                <div className="mb-6">
                  <button
                    onClick={handleSpeakQuestion}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                      voice.isSpeaking
                        ? 'bg-rose-100 text-rose-700 border border-rose-300 animate-pulse'
                        : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                    }`}
                  >
                    {voice.isSpeaking ? (
                      <>
                        <VolumeX className="w-4 h-4" />
                        <span>{t('conv_stopSpeaking') || 'Stop Voice'}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4 text-amber-600" />
                        <span>{t('conv_listenQuestion') || 'Listen to question'}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* ── HERO MICROPHONE BUTTON ────────────────────────────── */}
                <div className="my-6 text-center">
                  <button
                    type="button"
                    onClick={handleMic}
                    className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full mx-auto flex items-center justify-center transition-all duration-300 shadow-xl active:scale-95 ${
                      voice.isRecording
                        ? 'bg-rose-500 text-white ring-8 ring-rose-200 animate-pulse'
                        : 'bg-gradient-to-tr from-amber-500 via-amber-600 to-yellow-500 text-white hover:scale-105 ring-4 ring-amber-100 shadow-amber-300/50'
                    }`}
                    title={voice.isRecording ? 'Listening... Tap to stop' : 'Tap to speak'}
                  >
                    {voice.isRecording ? (
                      <MicOff className="w-10 h-10 sm:w-12 sm:h-12" />
                    ) : (
                      <Mic className="w-10 h-10 sm:w-12 sm:h-12" />
                    )}

                    {/* Outer pulsating ring while recording */}
                    {voice.isRecording && (
                      <span className="absolute inset-0 rounded-full border-4 border-rose-400 animate-ping opacity-75 pointer-events-none" />
                    )}
                  </button>

                  <div className="mt-3">
                    <p className="text-sm font-extrabold text-gray-800">
                      {voice.isRecording ? t('conv_listening') : t('conv_tapToSpeak')}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {t('conv_micHeroHint') || 'I can understand Telugu, Hindi, Kannada and English.'}
                    </p>
                  </div>
                </div>

                {/* Interim Live Speech Transcript Feedback */}
                {voice.isRecording && voice.interimText && (
                  <div className="my-3 p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-2 text-xs font-bold text-amber-900 animate-pulse">
                    <Loader2 className="w-4 h-4 animate-spin text-amber-600 flex-shrink-0" />
                    <span>"{voice.interimText}"</span>
                  </div>
                )}

                {/* Text Input Alternative */}
                <div className="mt-6 pt-6 border-t border-gray-100">
                  <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">
                    ⌨️ Or type your answer:
                  </label>

                  {currentQ.type === 'select' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {currentQ.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            dispatch({ type: 'SET_KYC_ANSWER', payload: { key: currentQ.key, value: opt } })
                            submitAnswer(opt)
                          }}
                          className={`p-3 rounded-xl border text-xs sm:text-sm font-semibold text-left transition-all flex items-center justify-between ${
                            answers[currentQ.key] === opt
                              ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-sm'
                              : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <span>{opt}</span>
                          {answers[currentQ.key] === opt && <Check className="w-4 h-4 text-amber-600" />}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type={currentQ.type}
                        value={answers[currentQ.key] || ''}
                        onChange={(e) => {
                          dispatch({ type: 'SET_KYC_ANSWER', payload: { key: currentQ.key, value: e.target.value } })
                          setError('')
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder={voice.isRecording ? (t('conv_speak_now') || 'Speak now...') : placeholderText}
                        inputMode={currentQ.inputMode}
                        maxLength={currentQ.maxLength}
                        readOnly={voice.isRecording}
                        className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-800 outline-none focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-200 transition-all"
                      />
                      <button
                        onClick={handleNext}
                        className="px-5 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-xs sm:text-sm shadow-sm transition-all flex items-center gap-1"
                      >
                        <span>{t('btn_next')}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {error && (
                    <p className="mt-3 text-xs font-semibold text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" /> {error}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="flex items-center justify-between pt-6 mt-6 border-t border-gray-100">
              <button
                onClick={goBack}
                disabled={step === 0}
                className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-800 disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" /> {t('btn_back')}
              </button>

              {/* Step dots */}
              <div className="flex items-center gap-1.5">
                {questions.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => goToStep(i)}
                    className={`w-2.5 h-2.5 rounded-full transition-all ${
                      i === step
                        ? 'bg-amber-600 w-6'
                        : answers[questions[i].key]
                        ? 'bg-emerald-500'
                        : 'bg-gray-200 hover:bg-gray-300'
                    }`}
                    title={`Step ${i + 1}`}
                  />
                ))}
              </div>

              <button
                onClick={handleNext}
                className="px-4 py-2 text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1"
              >
                {t('btn_next')} <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN (5 COLS): LIVE OFFICIAL ENGLISH FORM PREVIEW ──── */}
        <div className="lg:col-span-5">
          <div className="bg-white border-2 border-gray-300 rounded-3xl p-6 shadow-sm sticky top-24 font-sans">
            {/* Form Paper Header */}
            <div className="border-b-2 border-gray-800 pb-4 mb-4 text-center">
              <div className="flex items-center justify-center gap-2 text-[10px] font-extrabold tracking-widest text-gray-500 uppercase mb-1">
                <Shield className="w-3.5 h-3.5 text-gray-700" />
                {t('split_demo_watermark') || 'OFFICIAL BANK APPLICATION (DEMO)'}
              </div>
              <h3 className="font-extrabold text-sm sm:text-base text-gray-900 tracking-tight uppercase">
                {activeForm.title.en}
              </h3>
              <p className="text-[10px] text-gray-500">Form Ref: FS-BNK-{activeForm.id.toUpperCase()}-2026</p>
            </div>

            {/* Live Indicator Pill */}
            <div className="flex items-center justify-between mb-4 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-emerald-800 text-[11px] font-bold">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
                Live English Sheet
              </span>
              <span>{answeredCount}/{TOTAL} Filled</span>
            </div>

            {/* Fields Sheet Table */}
            <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1 scrollbar-thin">
              {questions.map((q, idx) => {
                const isCurrent = idx === step
                const val = answers[q.key]
                return (
                  <div
                    key={q.key}
                    onClick={() => goToStep(idx)}
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      isCurrent
                        ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-200 shadow-sm'
                        : val
                        ? 'bg-gray-50/60 border-gray-200 hover:border-gray-300'
                        : 'bg-white border-dashed border-gray-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-bold text-[10px] uppercase tracking-wider text-gray-500">
                        {q.englishLabel || q.key}
                      </span>
                      {isCurrent && (
                        <span className="text-[9px] font-extrabold px-1.5 py-0.5 bg-amber-500 text-white rounded">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-gray-900 truncate">
                      {val ? (
                        <span className="text-gray-900">{val}</span>
                      ) : (
                        <span className="text-gray-400 italic text-[11px]">Pending voice answer...</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Bottom Form Footer note */}
            <div className="mt-4 pt-3 border-t border-gray-200 text-[10px] text-gray-400 text-center flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Answers translated to standard English format in real time</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
