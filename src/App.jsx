import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { FormProvider } from './context/FormContext'
import Layout from './components/Layout'
import Home from './components/Home'
import BankFormsHub from './components/BankFormsHub'
import FileUpload from './components/FileUpload'
import FormPreview from './components/FormPreview'
import PersonalInfoForm from './components/PersonalInfoForm'
import AIAssistant from './components/AIAssistant'
import FilledForm from './components/FilledForm'
import FormHistory from './components/FormHistory'
import BankKYCForm from './components/BankKYCForm'
import ConversationalForm from './components/ConversationalForm'

function App() {
  return (
    <FormProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            {/* New Hero Home */}
            <Route path="/" element={<Home />} />

            {/* Bank Forms Selection & Completion */}
            <Route path="/bank-forms" element={<BankFormsHub />} />
            <Route path="/bank-forms/chat" element={<ConversationalForm />} />
            <Route path="/bank-forms/step" element={<BankKYCForm />} />

            {/* Backward Compatibility for previous links */}
            <Route path="/bank-kyc" element={<BankFormsHub />} />
            <Route path="/bank-kyc/form" element={<BankKYCForm />} />
            <Route path="/bank-kyc/chat" element={<ConversationalForm />} />

            {/* Existing PDF & AI Tools */}
            <Route path="/upload" element={<FileUpload />} />
            <Route path="/preview" element={<FormPreview />} />
            <Route path="/personal-info" element={<PersonalInfoForm />} />
            <Route path="/assistant" element={<AIAssistant />} />
            <Route path="/filled" element={<FilledForm />} />
            <Route path="/history" element={<FormHistory />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </FormProvider>
  )
}

export default App
