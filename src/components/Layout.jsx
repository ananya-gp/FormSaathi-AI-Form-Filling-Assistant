import { NavLink, useNavigate } from 'react-router-dom'
import {
  Home, Building2, Upload, User, Bot, History,
  Globe, Sparkles, HeartHandshake, Check, ChevronDown
} from 'lucide-react'
import { useForm } from '../context/FormContext'
import useTranslation from '../i18n/useTranslation'
import { useState } from 'react'

const navItems = [
  { to: '/', icon: Home, labelKey: 'nav_home', defaultLabel: 'Home' },
  { to: '/bank-forms', icon: Building2, labelKey: 'nav_bank_forms', defaultLabel: 'Bank Forms', highlight: true },
  { to: '/upload', icon: Upload, labelKey: 'nav_upload', defaultLabel: 'Upload PDF' },
  { to: '/personal-info', icon: User, labelKey: 'nav_my_info', defaultLabel: 'My Info' },
  { to: '/assistant', icon: Bot, labelKey: 'nav_assistant', defaultLabel: 'AI Chat' },
  { to: '/history', icon: History, labelKey: 'nav_history', defaultLabel: 'History' },
]

const LANGUAGES = [
  { code: 'te', label: 'Telugu', native: 'తెలుగు', flag: '🇮🇳' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', flag: '🇮🇳' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'en', label: 'English', native: 'English', flag: '🇬🇧' },
]

export default function Layout({ children }) {
  const { state, dispatch } = useForm()
  const { t, lang } = useTranslation()
  const navigate = useNavigate()
  const [langDropdownOpen, setLangDropdownOpen] = useState(false)

  const selectLanguage = (code) => {
    dispatch({ type: 'SET_LANGUAGE', payload: code })
    setLangDropdownOpen(false)
  }

  const currentLangObj = LANGUAGES.find(l => l.code === lang) || LANGUAGES[3]

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-gray-900 font-sans">
      {/* ── Top Navigation Bar ─────────────────────────────────────────── */}
      <header className="bg-white/90 backdrop-blur-md border-b border-amber-100/80 sticky top-0 z-50 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          {/* Logo & Brand */}
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 bg-gradient-to-tr from-amber-500 via-amber-600 to-yellow-500 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <span className="text-xl">🤝</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-lg font-black tracking-tight text-gray-900 group-hover:text-amber-700 transition-colors">
                  FormSaathi
                </h1>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-amber-100 text-amber-800">
                  AI
                </span>
              </div>
              <p className="text-[11px] font-medium text-gray-500">
                {t('brand_tagline') || 'AI Form Filling Assistant'}
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map(({ to, icon: Icon, labelKey, defaultLabel, highlight }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
                    isActive
                      ? highlight
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-amber-100 text-amber-900 shadow-xs'
                      : highlight
                      ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/60'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {t(labelKey) || defaultLabel}
              </NavLink>
            ))}
          </nav>

          {/* Right Area: Language Selector Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-amber-900 transition-all shadow-xs"
            >
              <span>{currentLangObj.flag}</span>
              <span className="hidden sm:inline">{currentLangObj.native}</span>
              <ChevronDown className="w-3.5 h-3.5 text-amber-700" />
            </button>

            {/* Language Dropdown Menu */}
            {langDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-gray-400 border-b border-gray-100">
                  Select Language
                </div>
                {LANGUAGES.map(({ code, label, native, flag }) => (
                  <button
                    key={code}
                    onClick={() => selectLanguage(code)}
                    className={`w-full px-3 py-2 text-left text-xs font-bold flex items-center justify-between hover:bg-amber-50 transition-colors ${
                      lang === code ? 'text-amber-700 bg-amber-50/60' : 'text-gray-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>{flag}</span>
                      <span>{native}</span>
                      <span className="text-[10px] text-gray-400 font-normal">({label})</span>
                    </span>
                    {lang === code && <Check className="w-4 h-4 text-amber-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── Main Content Body ──────────────────────────────────────────── */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6 sm:py-8">
        {children}
      </main>

      {/* ── Mobile Bottom Navigation Bar ───────────────────────────────── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-200 z-50 shadow-lg">
        <div className="flex justify-around py-2">
          {navItems.map(({ to, icon: Icon, labelKey, defaultLabel }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold transition-all ${
                  isActive
                    ? 'text-amber-700 scale-105'
                    : 'text-gray-400 hover:text-gray-600'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{t(labelKey) || defaultLabel}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
