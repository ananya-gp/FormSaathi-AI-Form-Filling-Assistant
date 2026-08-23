import { useForm } from '../context/FormContext'
import translations from './translations'

export default function useTranslation() {
  const { state } = useForm()
  const lang = state.language || 'en'

  const t = (key) => {
    return translations[lang]?.[key] || translations.en[key] || key
  }

  return { t, lang }
}
