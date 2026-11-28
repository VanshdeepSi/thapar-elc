import type { Route } from './http.js'

type Access = 'public' | 'student' | 'mentor' | 'admin'

interface Operation {
  method: 'get' | 'post' | 'put' | 'delete'
  path: string
  tag: string
  summary: string
  access: Access
  body?: Record<string, string>
}

const ACCESS_NOTE: Record<Access, string> = {
  public: 'No sign-in required.',
  student: 'Requires a signed-in session; see the summary for which roles may call it.',
  mentor: 'Requires a signed-in faculty or admin session.',
  admin: 'Requires a signed-in admin session.',
}

const operations: Operation[] = [
  {
    method: 'get',
    path: '/health',
    tag: 'System',
    access: 'public',
    summary: 'Service and database health',
  },

  {
    method: 'get',
    path: '/api/auth/config',
    tag: 'Authentication',
    access: 'public',
    summary: 'Sign-in methods available on this deployment',
  },
  {
    method: 'post',
    path: '/api/auth/google',
    tag: 'Authentication',
    access: 'public',
    summary: 'Exchange a Google ID token (@thapar.edu only) for a session cookie',
    body: { credential: 'Google Identity Services ID token' },
  },
  {
    method: 'post',
    path: '/api/auth/dev-login',
    tag: 'Authentication',
    access: 'public',
    summary: 'Local sign-in on loopback with DEV_LOGIN enabled and a seeded development database',
    body: { email: '@thapar.edu address', name: 'Display name for a new account (optional)' },
  },
  {
    method: 'get',
    path: '/api/auth/me',
    tag: 'Authentication',
    access: 'public',
    summary: 'The signed-in user, or null',
  },
  {
    method: 'post',
    path: '/api/auth/logout',
    tag: 'Authentication',
    access: 'public',
    summary: 'End the session and clear the cookie',
  },
  {
    method: 'post',
    path: '/api/auth/switch-role',
    tag: 'Authentication',
    access: 'admin',
    summary: 'Switch active workspace role (admin, faculty, or student)',
  },

  {
    method: 'get',
    path: '/api/projects',
    tag: 'Projects',
    access: 'public',
    summary: 'Approved projects in the active cycle (filters: department, openOnly)',
  },
  {
    method: 'get',
    path: '/api/verify/{certificateNumber}',
    tag: 'Verification',
    access: 'public',
    summary: 'Verify a certificate. Never exposes CGPA, phone, hostel or email',
  },

  {
    method: 'get',
    path: '/api/faculty/overview',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Active cycle and the projects you lead or co-mentor',
  },
  {
    method: 'get',
    path: '/api/faculty/applicants',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Applicants across every project you lead or co-mentor',
  },
  {
    method: 'get',
    path: '/api/faculty/mentors',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Accounts that can be credited as co-mentors',
  },
  {
    method: 'post',
    path: '/api/faculty/projects',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Create a draft proposal in the active cycle',
    body: {
      title: '5–160 characters',
      description: 'Up to 4000 characters',
      department: 'Department',
      prerequisites: 'Optional',
      seatsTotal: 'Whole number, 1–10',
      coMentorEmails: 'Up to 5 existing faculty emails',
      screeningInstructions: 'Optional',
      screeningQuestions: 'Up to 8 questions',
    },
  },
  {
    method: 'get',
    path: '/api/faculty/projects/{id}',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Project with co-mentors, slots, applicants and offers',
  },
  {
    method: 'put',
    path: '/api/faculty/projects/{id}',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Edit a draft or a proposal returned for changes (lead mentor)',
  },
  {
    method: 'delete',
    path: '/api/faculty/projects/{id}',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Delete a draft (lead mentor)',
  },
  {
    method: 'post',
    path: '/api/faculty/projects/{id}/submit',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Send a proposal to the admins for approval (lead mentor)',
  },
  {
    method: 'post',
    path: '/api/faculty/projects/{id}/withdraw',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Take a proposal awaiting review back to draft (lead mentor)',
  },
  {
    method: 'post',
    path: '/api/faculty/projects/{id}/slots',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Add an interview slot to an approved project',
    body: {
      mode: 'online | offline',
      locationOrUrl: 'Room, or https:// meeting link',
      startTime: 'ISO 8601, in the future',
      durationMinutes: '5–240',
      capacity: '1–50',
    },
  },
  {
    method: 'delete',
    path: '/api/faculty/projects/{id}/slots/{slotId}',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Remove a slot that has no bookings',
  },
  {
    method: 'post',
    path: '/api/faculty/projects/{id}/applicants/{enquiryId}/status',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Mark an applicant screened or declined',
    body: { status: 'screened | declined' },
  },
  {
    method: 'post',
    path: '/api/faculty/projects/{id}/applicants/{enquiryId}/offer',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Send an offer that expires in 24 hours, within open seats (lead mentor)',
  },
  {
    method: 'post',
    path: '/api/faculty/projects/{id}/offers/{offerId}/withdraw',
    tag: 'Faculty',
    access: 'mentor',
    summary: 'Withdraw a pending offer (lead mentor)',
  },

  {
    method: 'get',
    path: '/api/admin/dashboard',
    tag: 'Admin',
    access: 'admin',
    summary: 'Active cycle, proposal, seat, offer and account counts',
  },
  {
    method: 'get',
    path: '/api/admin/cycles',
    tag: 'Admin',
    access: 'admin',
    summary: 'All internship cycles',
  },
  {
    method: 'post',
    path: '/api/admin/cycles',
    tag: 'Admin',
    access: 'admin',
    summary: 'Create a cycle',
    body: {
      name: 'Cycle name',
      startDate: 'YYYY-MM-DD',
      endDate: 'YYYY-MM-DD',
      facultyProposalsDeadline: 'YYYY-MM-DD (optional)',
      studentEnrolmentDeadline: 'YYYY-MM-DD (optional)',
    },
  },
  {
    method: 'put',
    path: '/api/admin/cycles/{id}',
    tag: 'Admin',
    access: 'admin',
    summary: 'Edit a cycle',
  },
  {
    method: 'post',
    path: '/api/admin/cycles/{id}/activate',
    tag: 'Admin',
    access: 'admin',
    summary: 'Make this the single active cycle',
  },
  {
    method: 'post',
    path: '/api/admin/cycles/{id}/deactivate',
    tag: 'Admin',
    access: 'admin',
    summary: 'Close the cycle',
  },
  {
    method: 'get',
    path: '/api/admin/projects',
    tag: 'Admin',
    access: 'admin',
    summary: 'Submitted proposals (filters: status, cycleId). Drafts are never listed',
  },
  {
    method: 'get',
    path: '/api/admin/projects/{id}',
    tag: 'Admin',
    access: 'admin',
    summary: 'One proposal for review',
  },
  {
    method: 'post',
    path: '/api/admin/projects/{id}/review',
    tag: 'Admin',
    access: 'admin',
    summary: 'Approve, return for changes or reject a submitted proposal',
    body: {
      decision: 'approve | request_changes | reject',
      note: 'Required (10+ characters) unless approving',
      stipendFunded: 'Boolean, used when approving',
    },
  },
  {
    method: 'get',
    path: '/api/admin/students',
    tag: 'Admin',
    access: 'admin',
    summary: 'Students with application, offer and enrolment data (filter: q)',
  },
  {
    method: 'get',
    path: '/api/admin/users',
    tag: 'Admin',
    access: 'admin',
    summary: 'Accounts (filters: role, q)',
  },
  {
    method: 'post',
    path: '/api/admin/users',
    tag: 'Admin',
    access: 'admin',
    summary: 'Pre-register an account so its role applies at first sign-in',
    body: {
      email: '@thapar.edu address',
      name: 'Full name',
      role: 'student | faculty | admin',
      department: 'Optional',
    },
  },
  {
    method: 'put',
    path: '/api/admin/users/{id}',
    tag: 'Admin',
    access: 'admin',
    summary: 'Change an account role',
    body: { role: 'student | faculty | admin' },
  },
  {
    method: 'get',
    path: '/api/admin/audit',
    tag: 'Admin',
    access: 'admin',
    summary:
      'Search administrative history by q and action, ordered newest first. Each page has up to 100 entries.',
  },
  {
    method: 'get',
    path: '/api/admin/exports/projects.csv',
    tag: 'Admin',
    access: 'admin',
    summary: 'Submitted and reviewed projects as CSV',
  },

  {
    method: 'get',
    path: '/api/student/applications',
    tag: 'Student',
    access: 'student',
    summary: 'Your applications and offers',
  },
  {
    method: 'post',
    path: '/api/student/projects/{id}/apply',
    tag: 'Student',
    access: 'student',
    summary: 'Apply with screening answers and an optional interview slot',
    body: { answers: 'One answer per screening question', slotId: 'Optional slot id' },
  },
  {
    method: 'post',
    path: '/api/student/offers/{id}/respond',
    tag: 'Student',
    access: 'student',
    summary:
      'Accept or decline an offer within 24 hours. Accepting enrols you and closes other applications',
    body: { decision: 'accept | decline' },
  },
]

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
})

/** Routes declared with a `summary` in a feature module are documented from the route table. */
function fromRoutes(routes: Route[]): Operation[] {
  return routes
    .filter((item) => item.summary)
    .map((item) => ({
      method: item.method.toLowerCase() as Operation['method'],
      path: item.path.replace(/:([a-zA-Z]+)/g, '{$1}'),
      tag: item.tag ?? 'Portal',
      summary: item.summary ?? '',
      access: !item.roles
        ? 'public'
        : item.roles.includes('student')
          ? 'student'
          : item.roles.includes('faculty')
            ? 'mentor'
            : 'admin',
    }))
}

function buildPaths(all: Operation[]) {
  const paths: Record<string, Record<string, unknown>> = {}
  for (const operation of all) {
    const parameters = [...operation.path.matchAll(/\{(\w+)\}/g)].map((match) => ({
      name: match[1],
      in: 'path',
      required: true,
      schema: { type: 'string' },
    }))
    paths[operation.path] ??= {}
    paths[operation.path][operation.method] = {
      tags: [operation.tag],
      summary: operation.summary,
      description: ACCESS_NOTE[operation.access],
      ...(parameters.length ? { parameters } : {}),
      ...(operation.access === 'public' ? {} : { security: [{ sessionCookie: [] }] }),
      ...(operation.body
        ? {
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: Object.fromEntries(
                      Object.entries(operation.body).map(([name, description]) => [
                        name,
                        { description },
                      ]),
                    ),
                  },
                },
              },
            },
          }
        : {}),
      responses: {
        '200': {
          description: 'Success',
          content: operation.path.endsWith('/resume')
            ? { 'application/pdf': { schema: { type: 'string', format: 'binary' } } }
            : { 'application/json': { schema: { $ref: '#/components/schemas/Success' } } },
        },
        ...(operation.body
          ? { '400': errorResponse('Invalid input; `error` names the field') }
          : {}),
        ...(operation.access === 'public'
          ? {}
          : {
              '401': errorResponse('Not signed in'),
              '403': errorResponse('Signed in, but the role is not allowed'),
            }),
      },
    }
  }
  return paths
}

export const buildOpenApi = (routes: Route[]) => ({
  openapi: '3.1.0',
  info: {
    title: 'ELC Summer Internship Portal API',
    version: '1.1.0',
    description:
      'Backend API for the ELC Summer Internship Portal (TIET Patiala), a Cloudflare Worker backed by Postgres. Sessions are an HttpOnly cookie issued after Google sign-in with an @thapar.edu account; roles are enforced on every request.',
    contact: {
      name: 'Experiential Learning Centre (ELC) × MLSC TIET',
      email: 'elc_management@thapar.edu',
    },
  },
  servers: [
    { url: '/', description: 'Current environment' },
    { url: 'https://elc-backend.mlsctiet.com', description: 'Production Cloudflare Worker' },
  ],
  tags: [
    { name: 'System', description: 'Health and status' },
    { name: 'Authentication', description: 'Google sign-in for @thapar.edu accounts and sessions' },
    { name: 'Projects', description: 'Public directory of approved projects' },
    { name: 'Faculty', description: 'Proposals, slots, applicants and offers for mentors' },
    { name: 'Admin', description: 'Cycles, proposal review, accounts, audit log and exports' },
    { name: 'Student', description: 'Applications and offer responses' },
    { name: 'Verification', description: 'Public certificate verification' },
    { name: 'Portal', description: 'Pipeline, attendance, programme, support and people modules' },
  ],
  paths: buildPaths([...operations, ...fromRoutes(routes)]),
  components: {
    securitySchemes: {
      sessionCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: '__Host-elc_session',
        description: 'Local HTTP development uses elc_session.',
      },
    },
    schemas: {
      Success: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: { type: 'object' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: { type: 'string' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
})
