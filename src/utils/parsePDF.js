import * as pdfjsLib from 'pdfjs-dist'

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.mjs'

export async function parsePDF(file) {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const fields = []
  let fieldIndex = 0

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()

    for (const item of textContent.items) {
      const text = item.str.trim()
      if (!text) continue

      const isField = detectFieldLabel(text)
      if (isField) {
        fields.push({
          id: `field_${fieldIndex++}`,
          label: cleanFieldLabel(text),
          type: guessFieldType(text),
          value: '',
          required: text.includes('*') || text.includes('required'),
          page: i,
        })
      }
    }
  }

  if (fields.length === 0) {
    return generateFallbackFields(pdf)
  }

  return deduplicateFields(fields)
}

function detectFieldLabel(text) {
  const fieldPatterns = [
    /name/i, /address/i, /phone/i, /email/i, /date/i, /number/i,
    /city/i, /state/i, /pin/i, /code/i, /pan/i, /aadhaar/i,
    /gender/i, /male/i, /female/i, /dob/i, /birth/i,
    /sign/i, /father/i, /mother/i, /occupation/i, /income/i,
    /account/i, /ifsc/i, /bank/i, /branch/i,
    /nationality/i, /religion/i, /caste/i,
    /form/i, /application/i, /reference/i,
  ]

  return fieldPatterns.some((p) => p.test(text))
}

function cleanFieldLabel(text) {
  return text
    .replace(/[:\-*]+$/, '')
    .replace(/^\d+\.\s*/, '')
    .trim()
}

function guessFieldType(text) {
  if (/date|birth|dob/i.test(text)) return 'date'
  if (/email/i.test(text)) return 'email'
  if (/phone|mobile|tel/i.test(text)) return 'tel'
  if (/gender|sex/i.test(text)) return 'select'
  return 'text'
}

function deduplicateFields(fields) {
  const seen = new Set()
  return fields.filter((f) => {
    const key = f.label.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

async function generateFallbackFields(pdf) {
  const fields = []
  let fieldIndex = 0

  const commonFields = [
    { label: 'Full Name', type: 'text' },
    { label: 'Email', type: 'email' },
    { label: 'Phone Number', type: 'tel' },
    { label: 'Date of Birth', type: 'date' },
    { label: 'Address', type: 'text' },
    { label: 'City', type: 'text' },
    { label: 'State', type: 'text' },
    { label: 'PIN Code', type: 'text' },
  ]

  for (const f of commonFields) {
    fields.push({
      id: `field_${fieldIndex++}`,
      label: f.label,
      type: f.type,
      value: '',
      required: false,
      page: 1,
    })
  }

  return fields
}
