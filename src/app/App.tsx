import { Link,Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { ProtectedRoute } from '../components/RouteGuards'
import { AdminPage } from '../features/admin/AdminPage'
import { ChapterManagementPage } from '../features/admin/ChapterManagementPage'
import { LoginPage, RegisterPage } from '../features/auth/AuthPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { ExamPage } from '../features/exam/ExamPage'
import { ResultsPage } from '../features/results/ResultsPage'
import { QuestionManagementPage } from '../features/admin/QuestionManagementPage'
import { ExamManagementPage } from '../features/admin/ExamManagementPage'

function LandingPage() {
  return (
    <main
      className="grid min-h-screen place-items-center px-4 py-10"
      style={{
        backgroundColor: '#faf9ef',
        backgroundImage:
          'linear-gradient(rgba(0,107,102,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(0,107,102,0.07) 1px, transparent 1px)',
        backgroundSize: '36px 36px',
      }}
    >
      <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-xl shadow-slate-900/5 sm:p-10">

        {/* Brand */}
        <Link to="/" className="mb-8 flex items-center justify-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-800 text-2xl text-white">
            🎓
          </span>
          <span className="text-xl font-bold text-slate-900">
            ExamPrep Sprint
          </span>
        </Link>

        {/* Welcome message */}
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Welcome to ExamPrep Sprint
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          Build your confidence, strengthen your concepts, and prepare one
          question at a time.
        </p>

        {/* Main action */}
        <Link
          to="/register"
          className="mt-8 block w-full rounded-xl bg-teal-800 px-4 py-3 font-semibold text-white transition hover:bg-teal-900"
        >
          Create your account
        </Link>

        {/* Existing account */}
        <p className="mt-6 text-sm text-slate-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-teal-800 hover:text-teal-900"
          >
            Sign in
          </Link>
        </p>

        {/* Footer */}
        <p className="mt-8 text-xs text-slate-400">
          Learn at your pace. Improve with every question.
        </p>
      </section>
    </main>
  )
}

export function App() { return <Routes>
  <Route path="/" element={<LandingPage />} />
  <Route path="/login" element={<LoginPage />} />
  <Route path="/admin-login" element={<LoginPage adminOnly />} />
  <Route path="/register" element={<RegisterPage />} />
  <Route element={<ProtectedRoute />}>
  <Route element={<AppShell />}>
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/results/:attemptId" element={<ResultsPage />} />
  </Route>
</Route>
  <Route path="/exam/:examId" element={<ExamPage />} />
  <Route element={<ProtectedRoute allowRoles={['admin']} />}>
  <Route element={<AppShell />}>
    <Route path="/admin" element={<AdminPage />} />
    <Route
      path="/admin/subjects/:subjectId"
      element={<ChapterManagementPage />}
    />
    
    
  <Route
      path="/admin/subjects/:subjectId/chapters/:chapterId/questions/new"
      element={<QuestionManagementPage />}
   />

   <Route
     path="/admin/exams/new"
     element={<ExamManagementPage />}
   />  
      
  </Route>  
  <Route 
    path="/admin/exams/:examId/edit" element={<ExamManagementPage />}
  />
  </Route>
  <Route path="*" element={<Navigate to="/" replace />} />
</Routes> }

