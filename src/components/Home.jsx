import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from '../context/FormContext'
import useTranslation from '../i18n/useTranslation'
import {
  Globe, Mic, Sparkles, Building2, Upload, ShieldCheck,
  GraduationCap, ArrowRight, CheckCircle2, MessageSquareText,
  FileCheck2, Volume2, HelpCircle, HeartHandshake, Layers
} from 'lucide-react'
import { BANK_FORMS } from '../data/bankForms'

const LANGUAGES = [
  { code: 'te', label: 'Telugu', native: 'తెలుగు', flag: '🇮🇳', sub: 'తెలుగులో మాట్లాడండి' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', flag: '🇮🇳', sub: 'हिंदी में बात करें' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', flag: '🇮🇳', sub: 'ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ' },
  { code: 'en', label: 'English', native: 'English', flag: '🇬🇧', sub: 'Continue in English' },
]

export default function Home() {
  const { state, dispatch } = useForm()
  const navigate = useNavigate()
  const { t, lang } = useTranslation()

  const [selectedLang, setSelectedLang] = useState(state.language || 'en')

  const handleLanguageChange = (code) => {
    setSelectedLang(code)
    dispatch({ type: 'SET_LANGUAGE', payload: code })
  }

  const handleStartBankForm = (formId = 'account_opening') => {
    dispatch({ type: 'SET_SELECTED_FORM', payload: formId })
    navigate('/bank-forms/chat')
  }

  return (
    <div className="home-container">
      {/* ── 1. Hero Section ─────────────────────────────────────────────── */}
      <section className="hero-card">
        <div className="hero-badge-wrap">
          <span className="hero-namaste-badge">
            <span className="text-xl">🙏</span> {t('hero_namaste') || 'Namaste 👋'}
          </span>
          <span className="hero-subbadge">
            <Sparkles className="w-4 h-4 text-amber-500" />
            AI Voice-First Form Assistant
          </span>
        </div>

        <h1 className="hero-title">
          {t('hero_title') || 'Forms made simple.'}
        </h1>

        <p className="hero-subtitle">
          {t('hero_subtitle') || 'FormSaathi guides you through official forms in your own native language.'}
        </p>

        {/* 3 Value Pillars */}
        <div className="hero-features-grid">
          <div className="hero-feature-item">
            <div className="hero-feat-icon bg-amber-100 text-amber-700">
              <Globe className="w-5 h-5" />
            </div>
            <span>{t('hero_feature1') || 'Choose your language'}</span>
          </div>

          <div className="hero-feature-item">
            <div className="hero-feat-icon bg-emerald-100 text-emerald-700">
              <Mic className="w-5 h-5" />
            </div>
            <span>{t('hero_feature2') || 'Speak instead of typing'}</span>
          </div>

          <div className="hero-feature-item">
            <div className="hero-feat-icon bg-blue-100 text-blue-700">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <span>{t('hero_feature3') || 'Get guided one question at a time'}</span>
          </div>
        </div>

        {/* Big Hero CTA */}
        <div className="hero-cta-wrap">
          <button
            onClick={() => navigate('/bank-forms')}
            className="hero-main-cta"
          >
            <span>{t('hero_cta') || '✨ Start with FormSaathi'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          <button
            onClick={() => navigate('/upload')}
            className="hero-secondary-cta"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Custom PDF Form</span>
          </button>
        </div>
      </section>

      {/* ── 2. Beautiful Language Selection Cards ─────────────────────────── */}
      <section className="lang-section-card">
        <div className="section-header">
          <div className="section-icon-badge bg-amber-100 text-amber-800">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="section-heading">{t('lang_title') || 'Choose your language'}</h2>
            <p className="section-subheading">{t('lang_subtitle') || 'Select your preferred language to speak and listen'}</p>
          </div>
        </div>

        <div className="lang-cards-grid">
          {LANGUAGES.map(({ code, label, native, flag, sub }) => {
            const isSelected = selectedLang === code
            return (
              <button
                key={code}
                onClick={() => handleLanguageChange(code)}
                className={`lang-card-item ${isSelected ? 'lang-card-selected' : ''}`}
              >
                <div className="lang-card-top">
                  <span className="lang-card-flag">{flag}</span>
                  <span className="lang-card-native">{native}</span>
                </div>
                <span className="lang-card-sub">{sub}</span>
                <div className="lang-card-bottom">
                  <span className="lang-card-english">{label}</span>
                  {isSelected && (
                    <span className="lang-check-badge">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* ── 3. Saathi Friendly Assistant Banner ──────────────────────────── */}
      <section className="saathi-mascot-card">
        <div className="saathi-avatar">
          <span className="text-3xl">🤝</span>
        </div>
        <div className="saathi-bubble">
          <div className="saathi-name-tag">FormSaathi 🤝</div>
          <p className="saathi-quote">
            "{t('saathi_greeting') || "Don't worry! I'll help you complete this form step by step."}"
          </p>
          <div className="saathi-pills">
            <span className="saathi-pill">🎤 Telugu • Hindi • Kannada • English</span>
            <span className="saathi-pill">⚡ Real-time English Form Translation</span>
          </div>
        </div>
      </section>

      {/* ── 4. "What do you want to do?" Category Hub ─────────────────────── */}
      <section className="category-section">
        <div className="section-header">
          <div className="section-icon-badge bg-emerald-100 text-emerald-800">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="section-heading">{t('hero_what_title') || 'What do you want to do?'}</h2>
            <p className="section-subheading">{t('hero_what_sub') || 'Select a form category to fill with voice assistance'}</p>
          </div>
        </div>

        <div className="cat-cards-grid">
          {/* Card 1: Bank Forms */}
          <div
            onClick={() => navigate('/bank-forms')}
            className="cat-card cat-card-primary cursor-pointer group"
          >
            <div className="cat-card-header">
              <div className="cat-icon-box bg-amber-500 text-white">
                <Building2 className="w-7 h-7" />
              </div>
              <span className="cat-tag bg-amber-100 text-amber-800">6 Official Forms</span>
            </div>
            <h3 className="cat-card-title group-hover:text-amber-700 transition-colors">
              🏦 {t('cat_bank_title') || 'Bank Forms'}
            </h3>
            <p className="cat-card-desc">
              {t('cat_bank_desc') || 'Account Opening, KYC, Re-KYC, Nomination, Address & Contact Update'}
            </p>
            <div className="cat-card-footer">
              <span className="cat-cta-link text-amber-700 font-semibold">
                Explore Bank Forms →
              </span>
            </div>
          </div>

          {/* Card 2: Quick Voice KYC */}
          <div
            onClick={() => handleStartBankForm('kyc')}
            className="cat-card cat-card-emerald cursor-pointer group"
          >
            <div className="cat-card-header">
              <div className="cat-icon-box bg-emerald-600 text-white">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <span className="cat-tag bg-emerald-100 text-emerald-800">~3 mins Voice KYC</span>
            </div>
            <h3 className="cat-card-title group-hover:text-emerald-700 transition-colors">
              🪪 {t('cat_kyc_title') || 'Quick Voice KYC'}
            </h3>
            <p className="cat-card-desc">
              {t('cat_kyc_desc') || 'Complete full KYC identity verification in under 3 minutes with native voice.'}
            </p>
            <div className="cat-card-footer">
              <span className="cat-cta-link text-emerald-700 font-semibold">
                Start Voice KYC →
              </span>
            </div>
          </div>

          {/* Card 3: Upload Any PDF Form */}
          <div
            onClick={() => navigate('/upload')}
            className="cat-card cat-card-blue cursor-pointer group"
          >
            <div className="cat-card-header">
              <div className="cat-icon-box bg-blue-600 text-white">
                <Upload className="w-7 h-7" />
              </div>
              <span className="cat-tag bg-blue-100 text-blue-800">AI PDF Scanner</span>
            </div>
            <h3 className="cat-card-title group-hover:text-blue-700 transition-colors">
              📄 {t('cat_upload_title') || 'Upload Any PDF Form'}
            </h3>
            <p className="cat-card-desc">
              {t('cat_upload_desc') || 'Upload any government or custom PDF form. AI auto-detects fields.'}
            </p>
            <div className="cat-card-footer">
              <span className="cat-cta-link text-blue-700 font-semibold">
                Upload Document →
              </span>
            </div>
          </div>

          {/* Card 4: Govt Schemes & Scholarship */}
          <div
            onClick={() => handleStartBankForm('account_opening')}
            className="cat-card cat-card-purple cursor-pointer group"
          >
            <div className="cat-card-header">
              <div className="cat-icon-box bg-purple-600 text-white">
                <GraduationCap className="w-7 h-7" />
              </div>
              <span className="cat-tag bg-purple-100 text-purple-800">Templates</span>
            </div>
            <h3 className="cat-card-title group-hover:text-purple-700 transition-colors">
              🎓 {t('cat_govt_title') || 'Scholarship & Schemes'}
            </h3>
            <p className="cat-card-desc">
              {t('cat_govt_desc') || 'Citizen welfare schemes, scholarships, certificates & welfare applications.'}
            </p>
            <div className="cat-card-footer">
              <span className="cat-cta-link text-purple-700 font-semibold">
                View Templates →
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. Quick Bank Forms Carousel / Grid ──────────────────────────── */}
      <section className="bank-quick-section">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Featured Bank Forms</h2>
            <p className="text-sm text-gray-500">Official templates ready for voice-filling</p>
          </div>
          <button
            onClick={() => navigate('/bank-forms')}
            className="text-sm font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1"
          >
            View All 6 Forms <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BANK_FORMS.slice(0, 3).map((form) => {
            const FormIcon = form.icon
            const title = form.title[lang] || form.title.en
            const desc = form.description[lang] || form.description.en
            return (
              <div
                key={form.id}
                onClick={() => handleStartBankForm(form.id)}
                className="bank-mini-card cursor-pointer hover:shadow-md transition-all border border-gray-200 rounded-2xl p-5 bg-white flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${form.badgeColor} text-white flex items-center justify-center`}>
                      <FormIcon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 bg-gray-100 text-gray-700 rounded-full">
                      {form.estTime}
                    </span>
                  </div>
                  <h4 className="font-bold text-gray-900 text-base mb-1 line-clamp-1">{title}</h4>
                  <p className="text-xs text-gray-500 line-clamp-2 mb-4">{desc}</p>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-amber-700">
                  <span>Start Voice Form</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ── 6. "How FormSaathi Works" 5-Step Innovation Roadmap ───────────── */}
      <section className="how-it-works-card">
        <div className="section-header text-center max-w-xl mx-auto mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold mb-2">
            🏆 INNOVATION FOR EVERY CITIZEN
          </div>
          <h2 className="text-2xl font-bold text-gray-900">{t('how_title') || 'How FormSaathi Works'}</h2>
          <p className="text-sm text-gray-500 mt-1">{t('how_subtitle') || 'From your native voice to an official English application form in 5 simple steps'}</p>
        </div>

        <div className="how-steps-flow">
          <div className="how-step-node">
            <div className="how-step-num bg-amber-500 text-white">1</div>
            <div className="how-step-content">
              <h4 className="how-step-title">{t('how_step1_title') || '1. Choose Language'}</h4>
              <p className="how-step-text">{t('how_step1_desc') || 'Pick Telugu, Hindi, Kannada or English'}</p>
            </div>
          </div>

          <div className="how-step-arrow">→</div>

          <div className="how-step-node">
            <div className="how-step-num bg-emerald-500 text-white">2</div>
            <div className="how-step-content">
              <h4 className="how-step-title">{t('how_step2_title') || '2. Select Your Form'}</h4>
              <p className="how-step-text">{t('how_step2_desc') || 'Choose from 6 banking forms or upload PDF'}</p>
            </div>
          </div>

          <div className="how-step-arrow">→</div>

          <div className="how-step-node">
            <div className="how-step-num bg-blue-500 text-white">3</div>
            <div className="how-step-content">
              <h4 className="how-step-title">{t('how_step3_title') || '3. Speak Your Answers'}</h4>
              <p className="how-step-text">{t('how_step3_desc') || 'Answer one question at a time in your voice'}</p>
            </div>
          </div>

          <div className="how-step-arrow">→</div>

          <div className="how-step-node">
            <div className="how-step-num bg-indigo-500 text-white">4</div>
            <div className="how-step-content">
              <h4 className="how-step-title">{t('how_step4_title') || '4. Live English Form'}</h4>
              <p className="how-step-text">{t('how_step4_desc') || 'Watch the official English form fill in real-time'}</p>
            </div>
          </div>

          <div className="how-step-arrow">→</div>

          <div className="how-step-node">
            <div className="how-step-num bg-teal-500 text-white">5</div>
            <div className="how-step-content">
              <h4 className="how-step-title">{t('how_step5_title') || '5. Review & Download'}</h4>
              <p className="how-step-text">{t('how_step5_desc') || 'Confirm, print or save your completed form'}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
