import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { PageLoading } from '../components/layout/PageBoundary'
import SiteLayout from '../components/layout/SiteLayout'
import { useSession } from '../hooks/useSession'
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
const TeamPage = lazy(() => import('../pages/team/TeamPage'))
const VerifyPage = lazy(() => import('../pages/verify/VerifyPage'))
const PortalLayout = lazy(() => import('../pages/portal/components/PortalLayout'))
const DashboardPage = lazy(() => import('../pages/portal/dashboard/DashboardPage'))
const OpeningsPage = lazy(() => import('../pages/portal/openings/OpeningsPage'))
const OpeningPage = lazy(() => import('../pages/portal/openings/OpeningPage'))
const OpeningEditor = lazy(() => import('../pages/portal/openings/OpeningEditor'))
const OpeningsReview = lazy(() => import('../pages/portal/openings/OpeningsReview'))
const StudentsPage = lazy(() => import('../pages/portal/people/StudentsPage'))
const StudentPage = lazy(() => import('../pages/portal/people/StudentPage'))
const FacultyPage = lazy(() => import('../pages/portal/people/FacultyPage'))
const FacultyMemberPage = lazy(() => import('../pages/portal/people/FacultyMemberPage'))
const CyclesPage = lazy(() => import('../pages/portal/people/CyclesPage'))
const AuditPage = lazy(() => import('../pages/portal/people/AuditPage'))
const TeamsPage = lazy(() => import('../pages/portal/programme/TeamsPage'))
const EventsPage = lazy(() => import('../pages/portal/programme/EventsPage'))
const DoubtsPage = lazy(() => import('../pages/portal/support/DoubtsPage'))
const FacilitiesPage = lazy(() => import('../pages/portal/support/FacilitiesPage'))
const CommunityPage = lazy(() => import('../pages/portal/support/CommunityPage'))
const CertificatesPage = lazy(() => import('../pages/portal/records/CertificatesPage'))

/** `/portal/profile` is the signed-in person's own record. */
function OwnProfile() {
  const { user } = useSession()
  if (!user) return null
  return (
    <Navigate
      to={user.role === 'student' ? `/portal/students/${user.id}` : `/portal/faculty/${user.id}`}
      replace
    />
  )
}

export default function App() {
  const { user } = useSession()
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
        <Route path="team" element={<TeamPage />} />
        <Route path="activities" element={<ActivitiesPage />} />
        <Route path="activities/:slug" element={<ActivityPage />} />
        {/* Accounts are created at first Google sign-in, so there is no separate registration. */}
        <Route path="register" element={<Navigate to="/signin" replace />} />
        <Route path="signin" element={<AuthPage />} />
        <Route path="sign-in" element={<Navigate to="/signin" replace />} />
        <Route path="verify" element={<VerifyPage />} />
        <Route path="verify/:number" element={<VerifyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      {/* The signed-in portal is its own application: no public dock or footer. */}
      <Route
        path="portal"
        element={
          <Suspense fallback={<PageLoading />}>
            <PortalLayout key={user ? `${user.id}/${user.role}` : 'anonymous'} />
          </Suspense>
        }
      >
        <Route
          index
          element={
            <Navigate
              to={user?.role === 'faculty' ? '/portal/openings' : '/portal/dashboard'}
              replace
            />
          }
        />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="openings" element={<OpeningsPage />} />
        <Route path="openings/review" element={<OpeningsReview />} />
        <Route path="openings/new" element={<OpeningEditor key="new" />} />
        <Route path="openings/:id" element={<OpeningPage />} />
        <Route path="openings/:id/edit" element={<OpeningEditor key="edit" />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:id" element={<StudentPage />} />
        <Route path="faculty" element={<FacultyPage />} />
        <Route path="faculty/:id" element={<FacultyMemberPage />} />
        <Route path="profile" element={<OwnProfile />} />
        <Route path="cycles" element={<CyclesPage />} />
        <Route path="audit" element={<AuditPage />} />
        <Route path="teams" element={<TeamsPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="doubts" element={<DoubtsPage />} />
        <Route path="facilities" element={<FacilitiesPage />} />
        <Route path="community" element={<CommunityPage />} />
        <Route path="certificates" element={<CertificatesPage />} />
        <Route
          path="*"
          element={
            <Navigate
              to={user?.role === 'faculty' ? '/portal/openings' : '/portal/dashboard'}
              replace
            />
          }
        />
      </Route>
    </Routes>
  )
}
