import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, FileText, Loader2, AlertCircle, Image, File } from 'lucide-react'
import { useForm } from '../context/FormContext'
import { parsePDF } from '../utils/parsePDF'

const SUPPORTED_TYPES = {
  'application/pdf': 'PDF',
  'text/html': 'HTML',
  'image/jpeg': 'JPEG Image',
  'image/png': 'PNG Image',
  'image/jpg': 'JPG Image',
}

const SUPPORTED_EXTENSIONS = ['.pdf', '.html', '.htm', '.jpg', '.jpeg', '.png']

export default function FileUpload() {
  const { state, dispatch } = useForm()
  const navigate = useNavigate()
  const [isDragging, setIsDragging] = useState(false)
  const [isParsing, setIsParsing] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)

  const isImageFile = (file) => {
    return file.type.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name)
  }

  const isPDFFile = (file) => {
    return file.type === 'application/pdf' || file.name.endsWith('.pdf')
  }

  const isHTMLFile = (file) => {
    return file.type === 'text/html' || /\.(html|htm)$/i.test(file.name)
  }

  const handleFile = useCallback(async (file) => {
    if (!file) return

    dispatch({ type: 'SET_ERROR', payload: null })
    setSelectedFile(file)

    if (isImageFile(file)) {
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
      dispatch({ type: 'SET_UPLOADED_FILE', payload: { file, name: file.name } })
      dispatch({ type: 'SET_FORM_FIELDS', payload: [] })
      return
    }

    if (!isPDFFile(file) && !isHTMLFile(file)) {
      const ext = file.name.split('.').pop().toLowerCase()
      dispatch({
        type: 'SET_ERROR',
        payload: `Unsupported file type (.${ext}). Please upload a PDF, HTML, or image file (JPG/PNG).`
      })
      return
    }

    dispatch({ type: 'SET_UPLOADED_FILE', payload: { file, name: file.name } })
    dispatch({ type: 'SET_LOADING', payload: true })
    setIsParsing(true)

    try {
      let fields = []

      if (isPDFFile(file)) {
        fields = await parsePDF(file)
      } else if (isHTMLFile(file)) {
        const text = await file.text()
        const parser = new DOMParser()
        const doc = parser.parseFromString(text, 'text/html')
        const inputs = doc.querySelectorAll('input, select, textarea')
        fields = Array.from(inputs).map((el, i) => ({
          id: `field_${i}`,
          label: el.getAttribute('placeholder') || el.getAttribute('aria-label') || el.name || `Field ${i + 1}`,
          type: el.type || el.tagName.toLowerCase(),
          value: '',
          required: el.required || false,
        }))
      }

      dispatch({ type: 'SET_FORM_FIELDS', payload: fields })
      navigate('/preview')
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: `Error parsing file: ${err.message}` })
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
      setIsParsing(false)
    }
  }, [dispatch, navigate])

  const handleImageProceed = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    navigate('/bank-kyc')
  }

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }, [handleFile])

  const onDragOver = (e) => { e.preventDefault(); setIsDragging(true) }
  const onDragLeave = () => setIsDragging(false)

  const onFileSelect = (e) => {
    handleFile(e.target.files[0])
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Upload Your Form</h2>
        <p className="text-gray-500">Upload a PDF, HTML form, or image and let AI fill it for you</p>
      </div>

      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={`card border-2 border-dashed cursor-pointer transition-all duration-300 ${
          isDragging
            ? 'border-primary-500 bg-primary-50 scale-[1.02]'
            : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
        }`}
        onClick={() => document.getElementById('file-input').click()}
      >
        <input
          id="file-input"
          type="file"
          accept=".pdf,.html,.htm,.jpg,.jpeg,.png"
          onChange={onFileSelect}
          className="hidden"
        />
        <div className="flex flex-col items-center py-12">
          {isParsing ? (
            <Loader2 className="w-16 h-16 text-primary-500 mb-4 animate-spin" />
          ) : (
            <div className="w-20 h-20 bg-primary-100 rounded-2xl flex items-center justify-center mb-4">
              <Upload className="w-10 h-10 text-primary-600" />
            </div>
          )}
          <p className="text-lg font-semibold text-gray-700 mb-1">
            {isParsing ? 'Parsing form fields...' : 'Drop your form here'}
          </p>
          <p className="text-sm text-gray-400">
            or click to browse  •  PDF, HTML, or Image (JPG/PNG)
          </p>
        </div>
      </div>

      {state.error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{state.error}</span>
        </div>
      )}

      {previewUrl && selectedFile && (
        <div className="mt-6 card">
          <div className="flex items-center gap-3 mb-3">
            <Image className="w-5 h-5 text-primary-600" />
            <h3 className="font-semibold text-gray-800">{selectedFile.name}</h3>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            Image forms cannot be auto-filled. You can use the conversational form to enter your details instead.
          </p>
          <img
            src={previewUrl}
            alt="Uploaded form"
            className="w-full rounded-lg border border-gray-200 mb-4 max-h-96 object-contain"
          />
          <button onClick={handleImageProceed} className="btn-primary w-full">
            Fill Form Manually Instead →
          </button>
        </div>
      )}

      {state.formFields.length > 0 && (
        <div className="mt-6 card">
          <div className="flex items-center gap-3 mb-3">
            <FileText className="w-5 h-5 text-primary-600" />
            <h3 className="font-semibold text-gray-800">{state.fileName}</h3>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            Detected {state.formFields.length} form field(s)
          </p>
          <button onClick={() => navigate('/preview')} className="btn-primary w-full">
            Review Fields →
          </button>
        </div>
      )}

      {!selectedFile && !state.formFields.length && (
        <div className="mt-6 card">
          <div className="flex items-center gap-3 mb-3">
            <File className="w-5 h-5 text-gray-400" />
            <h3 className="font-semibold text-gray-700">Supported File Types</h3>
          </div>
          <ul className="text-sm text-gray-500 space-y-1 ml-8">
            <li>• PDF files (.pdf)</li>
            <li>• HTML forms (.html, .htm)</li>
            <li>• Images (.jpg, .jpeg, .png) — view only, fill manually</li>
          </ul>
          <p className="text-xs text-gray-400 mt-3">
            Tip: If you downloaded a form from a website, it is likely a PDF. Try selecting "Save as PDF" from your browser's print dialog.
          </p>
        </div>
      )}
    </div>
  )
}
