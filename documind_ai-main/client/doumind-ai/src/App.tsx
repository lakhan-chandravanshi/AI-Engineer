import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { WorkbenchLayout } from './components/layout/WorkbenchLayout'
import { AuthProvider } from './features/auth/AuthProvider'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/auth/RegisterPage'
import { RequireAuth } from './features/auth/RequireAuth'
import { WorkbenchProvider } from './features/workbench/WorkbenchProvider'
import { AnalysisHistoryPage } from './features/workbench/pages/AnalysisHistoryPage'
import { DashboardPage } from './features/workbench/pages/DashboardPage'
import { NewAnalysisPage } from './features/workbench/pages/NewAnalysisPage'
import { SettingsPage } from './features/workbench/pages/SettingsPage'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <WorkbenchProvider>
                  <WorkbenchLayout />
                </WorkbenchProvider>
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="new-analysis" element={<NewAnalysisPage />} />
            <Route path="analysis-history" element={<AnalysisHistoryPage />} />
            <Route path="analysis-history/:analysisId" element={<AnalysisHistoryPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
