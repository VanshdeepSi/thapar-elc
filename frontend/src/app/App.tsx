import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import SiteLayout from '../components/layout/SiteLayout'
import HomePage from '../pages/home/HomePage'
import NotFoundPage from '../pages/not-found/NotFoundPage'

const AboutPage = lazy(() => import('../pages/about/AboutPage'))
const ActivitiesPage = lazy(() => import('../pages/activities/ActivitiesPage'))
const ActivityPage = lazy(() => import('../pages/activities/ActivityPage'))
const AuthPage = lazy(() => import('../pages/auth/AuthPage'))
const PeoplePage = lazy(() => import('../pages/people/PeoplePage'))
const ProjectsPage = lazy(() => import('../pages/projects/ProjectsPage'))
const PersonPage = lazy(() => import('../pages/people/PersonPage'))
const ProjectPage = lazy(() => import('../pages/projects/ProjectPage'))
const InfrastructurePage = lazy(() => import('../pages/infrastructure/InfrastructurePage'))
const PublicationsPage = lazy(() => import('../pages/publications/PublicationsPage'))
const NewsPage = lazy(() => import('../pages/news/NewsPage'))
const ContactPage = lazy(() => import('../pages/contact/ContactPage'))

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
