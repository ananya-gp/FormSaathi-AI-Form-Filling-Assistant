import { useNavigate } from 'react-router-dom'
import { useForm } from '../context/FormContext'
import { ArrowLeft, Download, CheckCircle, Edit3 } from 'lucide-react'

export default function FilledForm() {
  const { state, dispatch } = useForm()
  const navigate = useNavigate()

  if (state.formFields.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500 mb-4">No form to display.</p>
        <button onClick={() => navigate('/')} className="btn-primary">Upload a Form</button>
      </div>
    )
  }

  const filledCount = state.formFields.filter((f) => state.filledFields[f.id]).length
  const totalCount = state.formFields.length
  const percentage = Math.round((filledCount / totalCount) * 100)

  const exportJSON = () => {
    const data = state.formFields.map((f) => ({
      label: f.label,
      value: state.filledFields[f.id] || '',
    }))
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `formsaathi-${state.fileName || 'form'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const saveToHistory = () => {
    dispatch({ type: 'SAVE_TO_HISTORY' })
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-1">Filled Form</h2>
        <p className="text-gray-500">Review and export your completed form</p>
      </div>

      <div className="card mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-600">Completion</span>
          <span className="text-sm font-bold text-primary-600">{percentage}%</span>
        </div>
        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full transition-all duration-700"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-2">{filledCount} of {totalCount} fields filled</p>
      </div>

      <div className="space-y-3">
        {state.formFields.map((field) => {
          const value = state.filledFields[field.id]
          return (
            <div key={field.id} className={`card flex items-center justify-between ${value ? 'border-accent-200' : 'border-red-100'}`}>
              <div className="flex-1">
                <p className="text-xs text-gray-400 uppercase tracking-wide">{field.label}</p>
                <p className={`text-sm font-medium mt-1 ${value ? 'text-gray-800' : 'text-red-400 italic'}`}>
                  {value || 'Not filled'}
                </p>
              </div>
              {value ? (
                <CheckCircle className="w-5 h-5 text-accent-500 flex-shrink-0" />
              ) : (
                <button
                  onClick={() => navigate('/preview')}
                  className="text-red-400 hover:text-red-600 flex-shrink-0"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex gap-3 mt-8">
        <button onClick={() => navigate('/personal-info')} className="btn-secondary flex-1 flex items-center justify-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={saveToHistory} className="btn-secondary flex-1 flex items-center justify-center gap-2">
          Save History
        </button>
        <button onClick={exportJSON} className="btn-primary flex-1 flex items-center justify-center gap-2">
          <Download className="w-4 h-4" /> Export
        </button>
      </div>
    </div>
  )
}
