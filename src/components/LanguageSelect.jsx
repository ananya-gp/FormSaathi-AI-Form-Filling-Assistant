import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from '../context/FormContext'
import { Globe, CheckCircle2, MessageCircle, LayoutGrid } from 'lucide-react'
import useTranslation from '../i18n/useTranslation'

const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English', flag: 'gb' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు', flag: 'in' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', flag: 'in' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', flag: 'in' },
]

const FORM_MODES = [
  {
    id: 'conversational',
    icon: MessageCircle,
    title: 'Conversational Form',
    description: 'One question at a time — FormSaathi guides you step by step',
  },
  {
    id: 'traditional',
    icon: LayoutGrid,
    title: 'Step-by-Step Form',
    description: 'Multi-step form with sections for Personal, Contact, and Account details',
  },
]

export default function LanguageSelect() {
  const { state, dispatch } = useForm()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [selectedLang, setSelectedLang] = useState(state.language)
  const [step, setStep] = useState('language') // 'language' | 'mode'

  const selectLanguage = (code) => {
    setSelectedLang(code)
    dispatch({ type: 'SET_LANGUAGE', payload: code })
    setStep('mode')
  }

  const selectMode = (mode) => {
    if (mode === 'conversational') {
      navigate('/bank-kyc/chat')
    } else {
      navigate('/bank-kyc/form')
    }
  }

  if (step === 'mode') {
    return (
      <div className="lang-page">
        <div className="lang-card">
          <div className="lang-icon-wrapper">
            <Globe className="lang-icon" />
          </div>

          <h2 className="lang-title">Choose How to Fill the Form</h2>
          <p className="lang-subtitle">Pick the experience you prefer</p>

          <div className="mode-grid">
            {FORM_MODES.map(({ id, icon: ModeIcon, title, description }) => (
              <button
                key={id}
                onClick={() => selectMode(id)}
                className="mode-card"
              >
                <div className="mode-card-icon">
                  <ModeIcon className="w-6 h-6 text-primary-600" />
                </div>
                <div className="mode-card-text">
                  <span className="mode-card-title">{title}</span>
                  <span className="mode-card-desc">{description}</span>
                </div>
              </button>
            ))}
          </div>

          <button
            onClick={() => setStep('language')}
            className="lang-back-btn"
          >
            ← Change language
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="lang-page">
      <div className="lang-card">
        <div className="lang-icon-wrapper">
          <Globe className="lang-icon" />
        </div>

        <h2 className="lang-title">{t('lang_title')}</h2>
        <p className="lang-subtitle">{t('lang_subtitle')}</p>

        <div className="lang-grid">
          {LANGUAGES.map(({ code, label, native, flag }) => (
            <button
              key={code}
              onClick={() => selectLanguage(code)}
              className={`lang-btn ${selectedLang === code ? 'lang-btn-selected' : ''}`}
            >
              <span className="lang-flag">{flag}</span>
              <span className="lang-btn-text">
                <span className="lang-btn-native">{native}</span>
                <span className="lang-btn-english">{label}</span>
              </span>
              {selectedLang === code && (
                <CheckCircle2 className="lang-check" />
              )}
            </button>
          ))}
        </div>

        <p className="lang-note">
          {t('lang_note')}
        </p>
      </div>
    </div>
  )
}
