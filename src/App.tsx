import { Navigate, Route, Routes } from 'react-router-dom'
import SiteLayout from './components/SiteLayout'
import HomePage from './pages/HomePage'
import ActivitiesPage from './pages/ActivitiesPage'
import ActivityPage from './pages/ActivityPage'
import AuthPage from './pages/AuthPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="activities" element={<ActivitiesPage />} />
        <Route path="activities/:slug" element={<ActivityPage />} />
        <Route path="register" element={<AuthPage key="register" mode="register" />} />
        <Route path="signin" element={<AuthPage key="signin" mode="signin" />} />
        <Route path="sign-in" element={<Navigate to="/signin" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
