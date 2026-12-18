import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Link, Outlet } from 'react-router'
import { AppLayout } from './AppLayout'
import { AuthGate } from './AuthGate'
import { useProfile } from './auth'
import { EmptyState, Skeleton } from '../components/ui'

const LoginPage = lazy(() => import('../features/auth/LoginPage'))
const ChangePasswordPage = lazy(() => import('../features/auth/ChangePasswordPage'))
const ForgotPasswordPage = lazy(() => import('../features/auth/ForgotPasswordPage'))
const HomePage = lazy(() => import('../features/work-orders/HomePage'))
const WorkOrdersListPage = lazy(() => import('../features/work-orders/WorkOrdersListPage'))
const WorkOrderDetailPage = lazy(() => import('../features/work-orders/WorkOrderDetailPage'))
const WorkOrderFormPage = lazy(() => import('../features/work-orders/WorkOrderFormPage'))
const ProfilePage = lazy(() => import('../features/profile/ProfilePage'))
const UsersPage = lazy(() => import('../features/users/UsersPage'))
const UserDetailPage = lazy(() => import('../features/users/UserDetailPage'))
const CatalogPage = lazy(() => import('../features/catalog/CatalogPage'))
const MorePage = lazy(() => import('../features/catalog/MorePage'))

function PageFallback() {
  return (
    <div className="page">
      <Skeleton height={40} />
      <Skeleton count={3} />
    </div>
  )
}

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageFallback />}>{children}</Suspense>
}

/** Esconde telas de gestão na interface. Não é segurança: a regra real está no banco (RLS/RPC). */
function ManagerOnly() {
  const user = useProfile()
  return user.role === 'gestor' ? (
    <Outlet />
  ) : (
    <div className="page">
      <EmptyState icon="alert" title="Tela disponível só para gestores" action={<Link className="btn btn--secondary" to="/">Ir para o início</Link>}>
        Funcionários veem as OS do próprio setor e o próprio perfil.
      </EmptyState>
    </div>
  )
}

function NotFound() {
  return (
    <div className="page">
      <EmptyState icon="search" title="Página não encontrada" action={<Link className="btn btn--secondary" to="/">Ir para o início</Link>} />
    </div>
  )
}

export const router = createBrowserRouter([
  { path: '/login', element: <Lazy><LoginPage /></Lazy> },
  { path: '/trocar-senha', element: <AuthGate allowPasswordChange><Lazy><ChangePasswordPage /></Lazy></AuthGate> },
  { path: '/esqueci-senha', element: <Lazy><ForgotPasswordPage /></Lazy> },
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <Lazy><HomePage /></Lazy> },
      { path: 'os', element: <Lazy><WorkOrdersListPage /></Lazy> },
      { path: 'os/:code', element: <Lazy><WorkOrderDetailPage /></Lazy> },
      { path: 'perfil', element: <Lazy><ProfilePage /></Lazy> },
      {
        element: <ManagerOnly />,
        children: [
          { path: 'os/nova', element: <Lazy><WorkOrderFormPage /></Lazy> },
          { path: 'os/:code/editar', element: <Lazy><WorkOrderFormPage /></Lazy> },
          { path: 'mais', element: <Lazy><MorePage /></Lazy> },
          { path: 'usuarios', element: <Lazy><UsersPage /></Lazy> },
          { path: 'usuarios/:id', element: <Lazy><UserDetailPage /></Lazy> },
          { path: 'setores', element: <Lazy><CatalogPage kind="sectors" /></Lazy> },
          { path: 'categorias', element: <Lazy><CatalogPage kind="categories" /></Lazy> },
          { path: 'locais', element: <Lazy><CatalogPage kind="locations" /></Lazy> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
