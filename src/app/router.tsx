import { lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { createBrowserRouter, Link, Outlet } from 'react-router'
import { AppLayout } from './AppLayout'
import { AuthGate } from './AuthGate'
import { useProfile } from './auth'
import { EmptyState, Skeleton } from '../components/ui'

const RELOAD_KEY = 'os-arena:chunk-reload'

/**
 * Carrega uma tela sob demanda. Se o arquivo da tela não vier (versão nova publicada, SW atualizado
 * em outra aba ou rede instável), recarrega a página uma vez para buscar o build atual; se falhar de
 * novo, o erro segue para o errorElement da rota.
 */
function lazyPage<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  return lazy(async () => {
    try {
      const mod = await load()
      sessionStorage.removeItem(RELOAD_KEY)
      return mod
    } catch (error) {
      if (!sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, '1')
        window.location.reload()
        return new Promise<never>(() => {})
      }
      throw error
    }
  })
}

const LoginPage = lazyPage(() => import('../features/auth/LoginPage'))
const ChangePasswordPage = lazyPage(() => import('../features/auth/ChangePasswordPage'))
const ForgotPasswordPage = lazyPage(() => import('../features/auth/ForgotPasswordPage'))
const HomePage = lazyPage(() => import('../features/work-orders/HomePage'))
const WorkOrdersListPage = lazyPage(() => import('../features/work-orders/WorkOrdersListPage'))
const WorkOrderDetailPage = lazyPage(() => import('../features/work-orders/WorkOrderDetailPage'))
const WorkOrderFormPage = lazyPage(() => import('../features/work-orders/WorkOrderFormPage'))
const ProfilePage = lazyPage(() => import('../features/profile/ProfilePage'))
const UsersPage = lazyPage(() => import('../features/users/UsersPage'))
const UserDetailPage = lazyPage(() => import('../features/users/UserDetailPage'))
const CatalogPage = lazyPage(() => import('../features/catalog/CatalogPage'))
const MorePage = lazyPage(() => import('../features/catalog/MorePage'))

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

/** Falha ao abrir uma tela (arquivo da versão antiga ou sem rede): mensagem clara e recarregar. */
function RouteError() {
  return (
    <div className="page" role="alert">
      <EmptyState
        icon="alert"
        title="Não foi possível abrir esta tela"
        action={
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              sessionStorage.removeItem(RELOAD_KEY)
              window.location.reload()
            }}
          >
            Recarregar
          </button>
        }
      >
        Pode haver uma versão nova do app ou falha de conexão. Recarregue para continuar.
      </EmptyState>
    </div>
  )
}

export const router = createBrowserRouter([
  { path: '/login', element: <Lazy><LoginPage /></Lazy>, errorElement: <RouteError /> },
  { path: '/trocar-senha', element: <AuthGate allowPasswordChange><Lazy><ChangePasswordPage /></Lazy></AuthGate>, errorElement: <RouteError /> },
  { path: '/esqueci-senha', element: <Lazy><ForgotPasswordPage /></Lazy>, errorElement: <RouteError /> },
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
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
