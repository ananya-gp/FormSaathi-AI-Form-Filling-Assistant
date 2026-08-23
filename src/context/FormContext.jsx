import { createContext, useContext, useReducer } from 'react'

const FormContext = createContext()

const initialState = {
  language: 'en',
  selectedFormId: 'account_opening',
  uploadedFile: null,
  fileName: '',
  formFields: [],
  personalInfo: {
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    dob: '',
    gender: '',
    nationality: '',
    panNumber: '',
    aadhaarNumber: '',
  },
  filledFields: {},
  aiSuggestions: [],
  formHistory: JSON.parse(localStorage.getItem('formsaathi_history') || '[]'),
  isLoading: false,
  error: null,
  kycAnswers: {},
  kycStep: 0,
  kycMode: 'question', // 'question' | 'confirm' | 'review' | 'done'
  kycPendingAnswer: '', // answer waiting for confirmation
}

function formReducer(state, action) {
  switch (action.type) {
    case 'SET_LANGUAGE':
      return { ...state, language: action.payload }
    case 'SET_SELECTED_FORM':
      return {
        ...state,
        selectedFormId: action.payload,
        kycAnswers: {},
        kycStep: 0,
        kycMode: 'question',
        kycPendingAnswer: '',
      }
    case 'SET_UPLOADED_FILE':
      return { ...state, uploadedFile: action.payload.file, fileName: action.payload.name }
    case 'SET_FORM_FIELDS':
      return { ...state, formFields: action.payload }
    case 'UPDATE_PERSONAL_INFO':
      return { ...state, personalInfo: { ...state.personalInfo, ...action.payload } }
    case 'SET_FILLED_FIELDS':
      return { ...state, filledFields: action.payload }
    case 'UPDATE_FILLED_FIELD':
      return { ...state, filledFields: { ...state.filledFields, [action.payload.key]: action.payload.value } }
    case 'SET_AI_SUGGESTIONS':
      return { ...state, aiSuggestions: action.payload }
    case 'ADD_AI_SUGGESTION':
      return { ...state, aiSuggestions: [...state.aiSuggestions, action.payload] }
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    case 'SET_ERROR':
      return { ...state, error: action.payload }
    case 'SAVE_TO_HISTORY': {
      const entry = {
        id: Date.now(),
        fileName: state.fileName || `Form_${state.selectedFormId || 'custom'}`,
        formType: state.selectedFormId,
        date: new Date().toISOString(),
        filledFields: state.filledFields,
        kycAnswers: state.kycAnswers,
        formFields: state.formFields,
      }
      const history = [entry, ...state.formHistory].slice(0, 20)
      localStorage.setItem('formsaathi_history', JSON.stringify(history))
      return { ...state, formHistory: history }
    }
    case 'LOAD_FROM_HISTORY': {
      const item = state.formHistory.find(h => h.id === action.payload)
      return item ? {
        ...state,
        formFields: item.formFields || [],
        filledFields: item.filledFields || {},
        kycAnswers: item.kycAnswers || {},
        selectedFormId: item.formType || state.selectedFormId,
        fileName: item.fileName
      } : state
    }
    case 'DELETE_FROM_HISTORY': {
      const history = state.formHistory.filter(h => h.id !== action.payload)
      localStorage.setItem('formsaathi_history', JSON.stringify(history))
      return { ...state, formHistory: history }
    }
    case 'SET_KYC_ANSWER':
      return {
        ...state,
        kycAnswers: { ...state.kycAnswers, [action.payload.key]: action.payload.value },
      }
    case 'SET_KYC_STEP':
      return { ...state, kycStep: action.payload }
    case 'SET_KYC_MODE':
      return { ...state, kycMode: action.payload }
    case 'SET_KYC_PENDING_ANSWER':
      return { ...state, kycPendingAnswer: action.payload }
    case 'CONFIRM_KYC_ANSWER': {
      const { key, value } = action.payload
      return {
        ...state,
        kycAnswers: { ...state.kycAnswers, [key]: value },
        kycPendingAnswer: '',
        kycMode: 'question',
      }
    }
    case 'RESET_KYC':
      return { ...state, kycAnswers: {}, kycStep: 0, kycMode: 'question', kycPendingAnswer: '' }
    case 'RESET':
      return { ...initialState, formHistory: state.formHistory }
    default:
      return state
  }
}

export function FormProvider({ children }) {
  const [state, dispatch] = useReducer(formReducer, initialState)

  return (
    <FormContext.Provider value={{ state, dispatch }}>
      {children}
    </FormContext.Provider>
  )
}

export function useForm() {
  const context = useContext(FormContext)
  if (!context) {
    throw new Error('useForm must be used within a FormProvider')
  }
  return context
}
