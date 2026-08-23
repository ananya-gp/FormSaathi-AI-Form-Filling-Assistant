import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Mic, MicOff, CheckCircle2, ArrowRight, ArrowLeft, RotateCcw,
  Building2, User, Calendar, Phone, MapPin, Briefcase,
  Users, Heart, FileCheck, Info, Volume2, VolumeX, Loader2, AlertCircle
} from 'lucide-react'
import useTranslation from '../i18n/useTranslation'
import { isSpeechRecognitionSupported, startRecognition, stopSpeaking } from '../utils/voiceService'

const TOTAL_STEPS = 4

const STEPS_KEYS = ['step_personal', 'step_contact', 'step_account', 'step_review']
const STEPS_ICONS = [User, Phone, Building2, FileCheck]

const INITIAL_STATE = {
  fullName: '',
  dateOfBirth: '',
  fatherName: '',
  mobileNumber: '',
  address: '',
  city: '',
  state: '',
  occupation: '',
  accountType: '',
  nomineeName: '',
}

const FIELD_QUESTIONS = {
  fullName: { en: 'What is your full name?', te: 'మీ పూర్తి పేరు ఏమిటి?', hi: 'आपका पूरा नाम क्या है?', kn: 'ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರು ಯಾವುದು?' },
  dateOfBirth: { en: 'What is your date of birth?', te: 'మీ పుట్టిన తేదీ ఏమిటి?', hi: 'आपकी जन्म तिथि क्या है?', kn: 'ನಿಮ್ಮ ಹುಟ್ಟಿದ ದಿನಾಂಕ ಯಾವುದು?' },
  fatherName: { en: "What is your father's or guardian's name?", te: 'మీ తండ్రి లేదా సంరక్షకుడి పేరు ఏమిటి?', hi: 'आपके पिता या अभिभावक का नाम क्या है?', kn: 'ನಿಮ್ಮ ತಂದೆ ಅಥವಾ ಸಂರಕ್ಷಕರ ಹೆಸರು ಯಾವುದು?' },
  mobileNumber: { en: 'What is your mobile number?', te: 'మీ మొబైల్ నంబర్ ఏమిటి?', hi: 'आपका मोबाइल नंबर क्या है?', kn: 'ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಯಾವುದು?' },
  address: { en: 'What is your address?', te: 'మీ చిరునామా ఏమిటి?', hi: 'आपका पता क्या है?', kn: 'ನಿಮ್ಮ ವಿಳಾಸ ಯಾವುದು?' },
  city: { en: 'Which city do you live in?', te: 'మీరు ఏ నగరంలో నివసిస్తున్నారు?', hi: 'आप किस शहर में रहते हैं?', kn: 'ನೀವು ಯಾವ ನಗರದಲ್ಲಿ ವಾಸಿಸುತ್ತೀರಿ?' },
  occupation: { en: 'What is your occupation?', te: 'మీ వృత్తి ఏమిటి?', hi: 'आपका व्यवसाय क्या है?', kn: 'ನಿಮ್ಮ ಉದ್ಯೋಗ ಯಾವುದು?' },
  nomineeName: { en: 'Who should be your account nominee?', te: 'మీ ఖాతా నామినీ ఎవరు?', hi: 'आपका खाता नामांकित व्यक्ति कौन होना चाहिए?', kn: 'ನಿಮ್ಮ ಖಾತೆ ನಾಮಿನಿ ಯಾರಾಗಿರಬೇಕು?' },
}

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu & Kashmir', 'Ladakh',
  'Chandigarh', 'Puducherry', 'Andaman & Nicobar',
  'Dadra & Nagar Haveli', 'Lakshadweep',
]

const ACCOUNT_TYPE_KEYS = ['account_savings', 'account_current', 'account_fixed', 'account_recurring']
const ACCOUNT_TYPE_VALUES = ['Savings Account', 'Current Account', 'Fixed Deposit', 'Recurring Deposit']

export default function BankKYCForm() {
  const navigate = useNavigate()
  const { t, lang } = useTranslation()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(INITIAL_STATE)
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [recordingField, setRecordingField] = useState(null)
  const [interimText, setInterimText] = useState('')
  const [voiceError, setVoiceError] = useState('')
  const [speakingField, setSpeakingField] = useState(null)
  const recHandleRef = useRef(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (recHandleRef.current) {
        recHandleRef.current.abort()
        recHandleRef.current = null
      }
    }
  }, [])

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }))
    }
  }

  const stopMic = () => {
    if (recHandleRef.current) {
      recHandleRef.current.stop()
      recHandleRef.current = null
    }
    setRecordingField(null)
    setInterimText('')
  }

  const handleMic = (field) => {
    if (recordingField === field) {
      stopMic()
      return
    }

    if (recHandleRef.current) {
      recHandleRef.current.abort()
      recHandleRef.current = null
    }

    setRecordingField(field)
    setInterimText('')
    setVoiceError('')
    stopSpeaking()
    setSpeakingField(null)

    if (!isSpeechRecognitionSupported()) {
      setVoiceError('Speech recognition not supported. Use Chrome or Edge.')
      setRecordingField(null)
      return
    }

    const recHandle = startRecognition(lang, {
      onResult: (text) => {
        if (!mountedRef.current) return
        update(field, text)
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
          setVoiceError('Voice not available for this language. Please type instead.')
        } else if (msg.includes('permission')) {
          setVoiceError(msg)
        } else {
          setVoiceError('Voice error. Please type instead.')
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
      setVoiceError('Failed to start speech recognition.')
      setRecordingField(null)
    }
  }

  const speakQuestion = (field) => {
    if (speakingField === field) {
      stopSpeaking()
      setSpeakingField(null)
      return
    }
    stopSpeaking()
    const q = FIELD_QUESTIONS[field]
    const questionText = q ? (q[lang] || q.en) : ''
    if (questionText) {
      const utterance = new SpeechSynthesisUtterance(questionText)
      utterance.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : lang === 'kn' ? 'kn-IN' : 'en-US'
      utterance.rate = 0.85
      utterance.onstart = () => { if (mountedRef.current) setSpeakingField(field) }
      utterance.onend = () => { if (mountedRef.current) setSpeakingField(null) }
      utterance.onerror = () => { if (mountedRef.current) setSpeakingField(null) }
      window.speechSynthesis.speak(utterance)
    }
  }

  useEffect(() => {
    stopMic()
    stopSpeaking()
    setSpeakingField(null)
    setInterimText('')
    setVoiceError('')
  }, [step])

  const validateStep = () => {
    const newErrors = {}

    if (step === 0) {
      if (!form.fullName.trim()) newErrors.fullName = t('err_fullName')
      if (!form.dateOfBirth) newErrors.dateOfBirth = t('err_dateOfBirth')
      if (!form.fatherName.trim()) newErrors.fatherName = t('err_fatherName')
    }

    if (step === 1) {
      if (!form.mobileNumber.trim()) newErrors.mobileNumber = t('err_mobileNumber')
      else if (!/^[6-9]\d{9}$/.test(form.mobileNumber.trim())) newErrors.mobileNumber = t('err_mobileNumber_invalid')
      if (!form.address.trim()) newErrors.address = t('err_address')
      if (!form.city.trim()) newErrors.city = t('err_city')
      if (!form.state) newErrors.state = t('err_state')
    }

    if (step === 2) {
      if (!form.occupation.trim()) newErrors.occupation = t('err_occupation')
      if (!form.accountType) newErrors.accountType = t('err_accountType')
      if (!form.nomineeName.trim()) newErrors.nomineeName = t('err_nomineeName')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const nextStep = () => {
    stopMic()
    stopSpeaking()
    setSpeakingField(null)
    if (validateStep()) {
      setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const prevStep = () => {
    stopMic()
    stopSpeaking()
    setSpeakingField(null)
    setStep((s) => Math.max(s - 1, 0))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = () => {
    stopMic()
    stopSpeaking()
    setSpeakingField(null)
    setSubmitted(true)
  }

  const handleReset = () => {
    stopMic()
    stopSpeaking()
    setSpeakingField(null)
    setForm(INITIAL_STATE)
    setErrors({})
    setStep(0)
    setSubmitted(false)
  }

  const progress = Math.round(((step + 1) / TOTAL_STEPS) * 100)

  if (submitted) {
    return (
      <div className="kyc-page">
        <div className="kyc-success">
          <div className="kyc-success-icon">
            <CheckCircle2 className="w-16 h-16" style={{ color: '#16a34a' }} />
          </div>
          <h2 className="kyc-title" style={{ fontSize: '1.75rem' }}>{t('success_title')}</h2>
          <p className="kyc-subtitle">{t('success_subtitle')}</p>

          <div className="kyc-card" style={{ marginTop: '1.5rem', textAlign: 'left' }}>
            <p style={{ fontWeight: 600, marginBottom: '0.75rem', fontSize: '1.125rem' }}>{t('success_details')}</p>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {Object.entries(form).map(([key, value]) => (
                <div key={key} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b', fontSize: '1.05rem' }}>{key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}</span>
                  <span style={{ fontWeight: 500, fontSize: '1.05rem' }}>{value || '\u2014'}</span>
                </div>
              ))}
            </div>
          </div>

          <button onClick={handleReset} className="kyc-btn kyc-btn-secondary" style={{ marginTop: '1.5rem', width: '100%' }}>
            <RotateCcw className="kyc-icon" /> {t('btn_startNew')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="kyc-page">
      <div className="kyc-header">
        <div className="kyc-header-icon">
          <Building2 className="w-8 h-8" style={{ color: '#2563eb' }} />
        </div>
        <div>
          <h2 className="kyc-title">{t('kyc_title')}</h2>
          <p className="kyc-subtitle">{t('kyc_subtitle')}</p>
        </div>
      </div>

      <div className="kyc-notice">
        <Info className="kyc-notice-icon" />
        <p>{t('kyc_notice')}</p>
      </div>

      {language !== 'en' && !voiceAvailable && (
        <div style={{ background: '#fffbeb', borderColor: '#f5d9c9' }}>
          <AlertCircle className="kyc-notice-icon" style={{ color: '#d97706' }} />
          <p style={{ color: '#d97706' }}>
            Indian language voice not available — English will be used for TTS. <br />
            To enable Telugu/Hindi/Kannada voices: <a href="https://support.microsoft.com/en-us/windows/add-or-change-voices-for-text-to-speech-9b06f168-97a3-4f9c-92e2-7a23c7a8b8c8" target="_blank" style={{ color: '#d97706', textDecoration: 'underline' }}>Install Indian language voice packs in Windows Settings</a>
          </p>
        </div>
      )}

      {voiceError && (
        <div className="kyc-notice" style={{ background: '#fef2f2', borderColor: '#fecaca' }}>
          <AlertCircle className="kyc-notice-icon" style={{ color: '#dc2626' }} />
          <p style={{ color: '#991b1b' }}>{voiceError}</p>
        </div>
      )}

      <div className="kyc-progress-container">
        <div className="kyc-progress-header">
          <span className="kyc-progress-label">{t('step_label')} {step + 1} {t('step_of')} {TOTAL_STEPS}</span>
          <span className="kyc-progress-percent">{progress}%</span>
        </div>
        <div className="kyc-progress-bar">
          <div className="kyc-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="kyc-steps">
          {STEPS_KEYS.map((key, i) => {
            const StepIcon = STEPS_ICONS[i]
            return (
              <div key={i} className={`kyc-step ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`}>
                <div className="kyc-step-circle">
                  {i < step ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <StepIcon className="w-5 h-5" />
                  )}
                </div>
                <span className="kyc-step-label">{t(key)}</span>
              </div>
            )
          })}
        </div>
      </div>

      {step === 0 && (
        <div className="kyc-section">
          <h3 className="kyc-section-title">
            <User className="kyc-section-icon" />
            {t('section_personal')}
          </h3>

          <KYCField
            label={t('field_fullName')}
            sublabel={t('field_fullName_sub')}
            value={form.fullName}
            onChange={(v) => update('fullName', v)}
            onMic={() => handleMic('fullName')}
            onSpeak={() => speakQuestion('fullName')}
            isRecording={recordingField === 'fullName'}
            isSpeaking={speakingField === 'fullName'}
            interimText={recordingField === 'fullName' ? interimText : ''}
            placeholder={t('field_fullName_placeholder')}
            error={errors.fullName}
            icon={<User className="kyc-field-icon" />}
            autoComplete="name"
          />

          <KYCField
            label={t('field_dateOfBirth')}
            sublabel={t('field_dateOfBirth_sub')}
            value={form.dateOfBirth}
            onChange={(v) => update('dateOfBirth', v)}
            type="date"
            error={errors.dateOfBirth}
            icon={<Calendar className="kyc-field-icon" />}
          />

          <KYCField
            label={t('field_fatherName')}
            sublabel={t('field_fatherName_sub')}
            value={form.fatherName}
            onChange={(v) => update('fatherName', v)}
            onMic={() => handleMic('fatherName')}
            onSpeak={() => speakQuestion('fatherName')}
            isRecording={recordingField === 'fatherName'}
            isSpeaking={speakingField === 'fatherName'}
            interimText={recordingField === 'fatherName' ? interimText : ''}
            placeholder={t('field_fatherName_placeholder')}
            error={errors.fatherName}
            icon={<Users className="kyc-field-icon" />}
          />
        </div>
      )}

      {step === 1 && (
        <div className="kyc-section">
          <h3 className="kyc-section-title">
            <Phone className="kyc-section-icon" />
            {t('section_contact')}
          </h3>

          <KYCField
            label={t('field_mobileNumber')}
            sublabel={t('field_mobileNumber_sub')}
            value={form.mobileNumber}
            onChange={(v) => update('mobileNumber', v.replace(/\D/g, '').slice(0, 10))}
            onMic={() => handleMic('mobileNumber')}
            onSpeak={() => speakQuestion('mobileNumber')}
            isRecording={recordingField === 'mobileNumber'}
            isSpeaking={speakingField === 'mobileNumber'}
            interimText={recordingField === 'mobileNumber' ? interimText : ''}
            placeholder={t('field_mobileNumber_placeholder')}
            error={errors.mobileNumber}
            icon={<Phone className="kyc-field-icon" />}
            inputMode="numeric"
          />

          <KYCField
            label={t('field_address')}
            sublabel={t('field_address_sub')}
            value={form.address}
            onChange={(v) => update('address', v)}
            onMic={() => handleMic('address')}
            onSpeak={() => speakQuestion('address')}
            isRecording={recordingField === 'address'}
            isSpeaking={speakingField === 'address'}
            interimText={recordingField === 'address' ? interimText : ''}
            placeholder={t('field_address_placeholder')}
            error={errors.address}
            icon={<MapPin className="kyc-field-icon" />}
          />

          <KYCField
            label={t('field_city')}
            sublabel={t('field_city_sub')}
            value={form.city}
            onChange={(v) => update('city', v)}
            onMic={() => handleMic('city')}
            onSpeak={() => speakQuestion('city')}
            isRecording={recordingField === 'city'}
            isSpeaking={speakingField === 'city'}
            interimText={recordingField === 'city' ? interimText : ''}
            placeholder={t('field_city_placeholder')}
            error={errors.city}
            icon={<MapPin className="kyc-field-icon" />}
          />

          <div className="kyc-field">
            <label className="kyc-label">{t('field_state')}</label>
            <p className="kyc-sublabel">{t('field_state_sub')}</p>
            <div className="kyc-input-wrapper">
              <div className="kyc-input-icon-wrapper">
                <MapPin className="kyc-field-icon" />
              </div>
              <select
                value={form.state}
                onChange={(e) => update('state', e.target.value)}
                className={`kyc-input ${errors.state ? 'kyc-input-error' : ''}`}
              >
                <option value="">{t('field_state_placeholder')}</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            {errors.state && <p className="kyc-error">{errors.state}</p>}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="kyc-section">
          <h3 className="kyc-section-title">
            <Building2 className="kyc-section-icon" />
            {t('section_account')}
          </h3>

          <KYCField
            label={t('field_occupation')}
            sublabel={t('field_occupation_sub')}
            value={form.occupation}
            onChange={(v) => update('occupation', v)}
            onMic={() => handleMic('occupation')}
            onSpeak={() => speakQuestion('occupation')}
            isRecording={recordingField === 'occupation'}
            isSpeaking={speakingField === 'occupation'}
            interimText={recordingField === 'occupation' ? interimText : ''}
            placeholder={t('field_occupation_placeholder')}
            error={errors.occupation}
            icon={<Briefcase className="kyc-field-icon" />}
          />

          <div className="kyc-field">
            <label className="kyc-label">{t('field_accountType')}</label>
            <p className="kyc-sublabel">{t('field_accountType_sub')}</p>
            <div className="kyc-radio-group">
              {ACCOUNT_TYPE_KEYS.map((key, i) => (
                <label
                  key={key}
                  className={`kyc-radio-card ${form.accountType === ACCOUNT_TYPE_VALUES[i] ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="accountType"
                    value={ACCOUNT_TYPE_VALUES[i]}
                    checked={form.accountType === ACCOUNT_TYPE_VALUES[i]}
                    onChange={(e) => update('accountType', e.target.value)}
                    className="sr-only"
                  />
                  <div className="kyc-radio-indicator">
                    {form.accountType === ACCOUNT_TYPE_VALUES[i] && <CheckCircle2 className="w-5 h-5" />}
                  </div>
                  <span className="kyc-radio-text">{t(key)}</span>
                </label>
              ))}
            </div>
            {errors.accountType && <p className="kyc-error">{errors.accountType}</p>}
          </div>

          <KYCField
            label={t('field_nomineeName')}
            sublabel={t('field_nomineeName_sub')}
            value={form.nomineeName}
            onChange={(v) => update('nomineeName', v)}
            onMic={() => handleMic('nomineeName')}
            onSpeak={() => speakQuestion('nomineeName')}
            isRecording={recordingField === 'nomineeName'}
            isSpeaking={speakingField === 'nomineeName'}
            interimText={recordingField === 'nomineeName' ? interimText : ''}
            placeholder={t('field_nomineeName_placeholder')}
            error={errors.nomineeName}
            icon={<Heart className="kyc-field-icon" />}
          />
        </div>
      )}

      {step === 3 && (
        <div className="kyc-section">
          <h3 className="kyc-section-title">
            <FileCheck className="kyc-section-icon" />
            {t('section_review')}
          </h3>
          <p className="kyc-review-subtitle">
            {t('review_subtitle')}
          </p>

          <ReviewSection title={t('section_personal')}>
            <ReviewRow label={t('field_fullName')} value={form.fullName} notProvided={t('review_notProvided')} />
            <ReviewRow label={t('field_dateOfBirth')} value={form.dateOfBirth} notProvided={t('review_notProvided')} />
            <ReviewRow label={t('field_fatherName')} value={form.fatherName} notProvided={t('review_notProvided')} />
          </ReviewSection>

          <ReviewSection title={t('section_contact')}>
            <ReviewRow label={t('field_mobileNumber')} value={form.mobileNumber} notProvided={t('review_notProvided')} />
            <ReviewRow label={t('field_address')} value={form.address} notProvided={t('review_notProvided')} />
            <ReviewRow label={t('field_city')} value={form.city} notProvided={t('review_notProvided')} />
            <ReviewRow label={t('field_state')} value={form.state} notProvided={t('review_notProvided')} />
          </ReviewSection>

          <ReviewSection title={t('section_account')}>
            <ReviewRow label={t('field_occupation')} value={form.occupation} notProvided={t('review_notProvided')} />
            <ReviewRow label={t('field_accountType')} value={form.accountType} notProvided={t('review_notProvided')} />
            <ReviewRow label={t('field_nomineeName')} value={form.nomineeName} notProvided={t('review_notProvided')} />
          </ReviewSection>
        </div>
      )}

      <div className="kyc-nav">
        {step > 0 ? (
          <button onClick={prevStep} className="kyc-btn kyc-btn-secondary">
            <ArrowLeft className="kyc-icon" /> {t('btn_back')}
          </button>
        ) : (
          <div />
        )}

        {step < TOTAL_STEPS - 1 ? (
          <button onClick={nextStep} className="kyc-btn kyc-btn-primary">
            {t('btn_next')} <ArrowRight className="kyc-icon" />
          </button>
        ) : (
          <button onClick={handleSubmit} className="kyc-btn kyc-btn-success">
            <CheckCircle2 className="kyc-icon" /> {t('btn_submit')}
          </button>
        )}
      </div>
    </div>
  )
}

function KYCField({ label, sublabel, value, onChange, onMic, onSpeak, isRecording, isSpeaking, interimText, placeholder, error, icon, type = 'text', inputMode, autoComplete }) {
  return (
    <div className="kyc-field">
      <label className="kyc-label">{label}</label>
      {sublabel && <p className="kyc-sublabel">{sublabel}</p>}

      {onSpeak && (
        <div style={{ marginBottom: '0.5rem' }}>
          <button
            type="button"
            onClick={onSpeak}
            className={`kyc-speak-btn ${isSpeaking ? 'kyc-speak-btn-active' : ''}`}
          >
            {isSpeaking ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
          </button>
        </div>
      )}

      <div className="kyc-input-wrapper">
        {icon && <div className="kyc-input-icon-wrapper">{icon}</div>}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={isRecording ? 'Speak now...' : placeholder}
          inputMode={inputMode}
          autoComplete={autoComplete}
          readOnly={isRecording}
          className={`kyc-input ${icon ? 'kyc-input-with-icon' : ''} ${onMic ? 'kyc-input-with-mic' : ''} ${error ? 'kyc-input-error' : ''} ${isRecording ? 'kyc-input-recording' : ''}`}
        />
        {onMic && (
          <button
            type="button"
            onClick={onMic}
            className={`kyc-mic-btn ${isRecording ? 'kyc-mic-recording' : ''}`}
            aria-label={isRecording ? `Stop speaking ${label}` : `Speak ${label}`}
          >
            {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
        )}
      </div>

      {isRecording && (
        <div className="kyc-recording-hint">
          <Loader2 className="w-4 h-4 kyc-spin" />
          <span>Listening...</span>
        </div>
      )}

      {isRecording && interimText && (
        <p style={{ marginTop: '0.25rem', fontSize: '0.875rem', color: '#6b7280', fontStyle: 'italic' }}>{interimText}</p>
      )}

      {error && <p className="kyc-error"><AlertCircle className="w-4 h-4" />{error}</p>}
    </div>
  )
}

function ReviewSection({ title, children }) {
  return (
    <div className="kyc-review-section">
      <div className="kyc-review-header">
        <span className="kyc-review-title">{title}</span>
      </div>
      <div className="kyc-review-rows">
        {children}
      </div>
    </div>
  )
}

function ReviewRow({ label, value, notProvided }) {
  return (
    <div className="kyc-review-row">
      <span className="kyc-review-label">{label}</span>
      <span className="kyc-review-value">{value || <span className="kyc-review-empty">{notProvided}</span>}</span>
    </div>
  )
}
