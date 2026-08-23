import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from '../context/FormContext'
import useTranslation from '../i18n/useTranslation'
import {
  Building2, ArrowRight, Mic, LayoutGrid, Clock,
  FileCheck, Shield, Sparkles, CheckCircle2, ChevronRight,
  Globe, MessageSquareText
} from 'lucide-react'
import { BANK_FORMS } from '../data/bankForms'

const LANGUAGES = [
  { code: 'te', label: 'Telugu', native: 'తెలుగు', flag: '🇮🇳' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', flag: '🇮🇳' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'en', label: 'English', native: 'English', flag: '🇬🇧' },
]

export default function BankFormsHub() {
  const { state, dispatch } = useForm()
  const navigate = useNavigate()
  const { t, lang } = useTranslation()

  const [activeCategory, setActiveCategory] = useState('all')

  const selectLanguage = (code) => {
    dispatch({ type: 'SET_LANGUAGE', payload: code })
  }

  const startForm = (formId, mode = 'chat') => {
    dispatch({ type: 'SET_SELECTED_FORM', payload: formId })
    if (mode === 'chat') {
      navigate('/bank-forms/chat')
    } else {
      navigate('/bank-forms/step')
    }
  }

  const filteredForms = activeCategory === 'all'
    ? BANK_FORMS
    : BANK_FORMS.filter(f => f.category.toLowerCase() === activeCategory.toLowerCase())

  return (
    <div className="bank-hub-page max-w-5xl mx-auto pb-16">
      {/* ── Top Hero Banner ────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 rounded-3xl p-6 sm:p-8 text-white mb-8 shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold mb-3">
            <Building2 className="w-4 h-4" />
            Official Banking Services
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
            {t('hub_title') || 'Select a Banking Form'}
          </h1>
          <p className="text-amber-100 text-sm sm:text-base leading-relaxed">
            {t('hub_subtitle') || 'Choose an official bank service form to fill with voice assistance in your preferred native language.'}
          </p>

          {/* Language Selector in Hub */}
          <div className="mt-5 flex flex-wrap items-center gap-2 pt-4 border-t border-white/20">
            <span className="text-xs font-medium text-amber-100 flex items-center gap-1.5 mr-1">
              <Globe className="w-3.5 h-3.5" /> Language:
            </span>
            {LANGUAGES.map(({ code, native, label, flag }) => (
              <button
                key={code}
                onClick={() => selectLanguage(code)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  lang === code
                    ? 'bg-white text-amber-900 shadow-md scale-105'
                    : 'bg-black/15 text-white hover:bg-white/20'
                }`}
              >
                <span>{flag}</span>
                <span>{native}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Decorative background watermark */}
        <div className="absolute -right-8 -bottom-8 opacity-10 text-white pointer-events-none">
          <Building2 className="w-64 h-64" />
        </div>
      </div>

      {/* ── Category Filters ────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
        {[
          { id: 'all', label: 'All Bank Forms' },
          { id: 'Accounts', label: 'Accounts & Deposits' },
          { id: 'Identity', label: 'KYC & Verification' },
          { id: 'Maintenance', label: 'Updates & Re-KYC' },
          { id: 'Security', label: 'Contact & Security' },
        ].map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setActiveCategory(id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeCategory === id
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Form Cards Grid (6 Banking Forms) ────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredForms.map((form) => {
          const FormIcon = form.icon
          const title = form.title[lang] || form.title.en
          const desc = form.description[lang] || form.description.en

          return (
            <div
              key={form.id}
              className="bank-form-card group bg-white border border-gray-200 rounded-3xl p-6 hover:shadow-xl hover:border-amber-400 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* Header row */}
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className={`w-13 h-13 rounded-2xl bg-gradient-to-br ${form.badgeColor} text-white flex items-center justify-center p-3 shadow-md flex-shrink-0 group-hover:scale-105 transition-transform`}>
                    <FormIcon className="w-7 h-7" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full">
                      <Clock className="w-3 h-3" />
                      {form.estTime}
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-1 bg-gray-100 text-gray-600 rounded-full">
                      {form.fieldCount} {t('hub_badge_fields') || 'fields'}
                    </span>
                  </div>
                </div>

                {/* Form Title & Description */}
                <h3 className="text-lg font-bold text-gray-900 group-hover:text-amber-700 transition-colors mb-2 leading-snug">
                  {title}
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-6">
                  {desc}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-gray-100 flex items-center gap-2">
                <button
                  onClick={() => startForm(form.id, 'chat')}
                  className="flex-1 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white px-4 py-3 rounded-xl font-bold text-xs sm:text-sm shadow-sm hover:shadow flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <Mic className="w-4 h-4 animate-pulse" />
                  <span>{t('hub_start_btn') || 'Fill with Voice →'}</span>
                </button>
                <button
                  onClick={() => startForm(form.id, 'step')}
                  className="px-3.5 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs transition-colors flex items-center gap-1"
                  title="Traditional Form"
                >
                  <LayoutGrid className="w-4 h-4 text-gray-500" />
                  <span className="hidden sm:inline">Classic</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Helpful Note Banner ─────────────────────────────────────────── */}
      <div className="mt-8 bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-start gap-4">
        <div className="w-9 h-9 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center flex-shrink-0 font-bold text-base">
          💡
        </div>
        <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
          <p className="font-bold mb-0.5">Live Real-Time Translation & English Form Filling</p>
          <p className="text-amber-800">
            When you speak in <strong>Telugu, Hindi, or Kannada</strong>, FormSaathi translates your voice in real time and automatically fills the standard official <strong>English banking application sheet</strong> shown on the right side!
          </p>
        </div>
      </div>
    </div>
  )
}
