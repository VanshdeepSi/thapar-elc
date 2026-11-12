import { PeoplePage, ProjectsPage, PersonPage, ProjectPage } from './pages/PortfolioPages'
import { Navigate, Route, Routes } from 'react-router-dom'
import AboutPage from './pages/AboutPage'
import { InfrastructurePage, PublicationsPage, NewsPage, ContactPage } from './pages/CentrePages'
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
        <Route path="about" element={<AboutPage />} />
        <Route path="people" element={<PeoplePage />} />
        <Route path="people/:id" element={<PersonPage />} />
        <Route path="infrastructure" element={<InfrastructurePage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="projects/:id" element={<ProjectPage />} />
        <Route path="publications" element={<PublicationsPage />} />
        <Route path="news" element={<NewsPage />} />
        <Route path="contact" element={<ContactPage />} />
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
