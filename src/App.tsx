import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import SiteLayout from './components/SiteLayout'
import NotFoundPage from './pages/NotFoundPage'

const HomePage = lazy(() => import('./pages/HomePage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const ActivitiesPage = lazy(() => import('./pages/ActivitiesPage'))
const ActivityPage = lazy(() => import('./pages/ActivityPage'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const PeoplePage = lazy(() =>
  import('./pages/PortfolioPages').then((module) => ({ default: module.PeoplePage })),
)
const ProjectsPage = lazy(() =>
  import('./pages/PortfolioPages').then((module) => ({ default: module.ProjectsPage })),
)
const PersonPage = lazy(() =>
  import('./pages/PortfolioPages').then((module) => ({ default: module.PersonPage })),
)
const ProjectPage = lazy(() =>
  import('./pages/PortfolioPages').then((module) => ({ default: module.ProjectPage })),
)
const InfrastructurePage = lazy(() =>
  import('./pages/CentrePages').then((module) => ({ default: module.InfrastructurePage })),
)
const PublicationsPage = lazy(() =>
  import('./pages/CentrePages').then((module) => ({ default: module.PublicationsPage })),
)
const NewsPage = lazy(() =>
  import('./pages/CentrePages').then((module) => ({ default: module.NewsPage })),
)
const ContactPage = lazy(() =>
  import('./pages/CentrePages').then((module) => ({ default: module.ContactPage })),
)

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
