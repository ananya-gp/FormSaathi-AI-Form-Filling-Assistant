import { useNavigate } from 'react-router-dom'
import { useForm } from '../context/FormContext'
import { Clock, Trash2, FileText } from 'lucide-react'

export default function FormHistory() {
  const { state, dispatch } = useForm()
  const navigate = useNavigate()

  const loadItem = (id) => {
    dispatch({ type: 'LOAD_FROM_HISTORY', payload: id })
    navigate('/filled')
  }

  const deleteItem = (id, e) => {
    e.stopPropagation()
    dispatch({ type: 'DELETE_FROM_HISTORY', payload: id })
  }

  if (state.formHistory.length === 0) {
    return (
      <div className="text-center py-20">
        <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-700 mb-2">No History Yet</h3>
        <p className="text-gray-500 mb-6">Fill and save a form to see it here</p>
        <button onClick={() => navigate('/')} className="btn-primary">Upload a Form</button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-1">Form History</h2>
        <p className="text-gray-500">Your recently filled forms (stored locally)</p>
      </div>

      <div className="space-y-3">
        {state.formHistory.map((item) => (
          <div
            key={item.id}
            onClick={() => loadItem(item.id)}
            className="card flex items-center gap-4 cursor-pointer hover:border-primary-200 hover:shadow-md transition-all"
          >
            <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
              <FileText className="w-6 h-6 text-primary-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-800 truncate">{item.fileName}</p>
              <p className="text-xs text-gray-400">
                {new Date(item.date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {' '}&bull;{' '}
                {Object.values(item.filledFields).filter(Boolean).length} fields filled
              </p>
            </div>
            <button
              onClick={(e) => deleteItem(item.id, e)}
              className="p-2 text-gray-300 hover:text-red-500 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
