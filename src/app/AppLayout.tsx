import { useMemo } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { DemoProvider, useDemo } from './demo-store'
import { useAuth, useProfile } from './auth'
import { AuthGate } from './AuthGate'
import type { User } from '../types/domain'
import { useOnline } from '../lib/hooks'
import { Icon, type IconName } from '../components/Icon'
import { Avatar, OfflineNotice } from '../components/ui'
import { PwaUpdatePrompt } from './PwaUpdatePrompt'

interface NavItem {
  to: string
  label: string
  icon: IconName
  cta?: boolean
  end?: boolean
}

const MANAGER_NAV: NavItem[] = [
  { to: '/', label: 'Início', icon: 'home', end: true },
  { to: '/os', label: 'OS', icon: 'list', end: true },
  { to: '/os/nova', label: 'Nova OS', icon: 'plus', cta: true },
  { to: '/mais', label: 'Mais', icon: 'more' },
]

const MANAGER_SIDEBAR: { group?: string; items: NavItem[] }[] = [
  {
    items: [
      { to: '/', label: 'Início', icon: 'home', end: true },
      { to: '/os', label: 'Ordens de serviço', icon: 'list', end: true },
      { to: '/os/nova', label: 'Nova OS', icon: 'plus', cta: true },
    ],
  },
  {
    group: 'Cadastros',
    items: [
      { to: '/setores', label: 'Setores', icon: 'layers' },
      { to: '/usuarios', label: 'Usuários', icon: 'users' },
      { to: '/categorias', label: 'Categorias', icon: 'folder' },
      { to: '/locais', label: 'Locais', icon: 'building' },
    ],
  },
  { group: 'Conta', items: [{ to: '/perfil', label: 'Meu perfil', icon: 'user' }] },
]

const STAFF_NAV: NavItem[] = [
  { to: '/', label: 'Início', icon: 'home', end: true },
  { to: '/os', label: 'OS do setor', icon: 'list', end: true },
  { to: '/perfil', label: 'Meu perfil', icon: 'user' },
]

function NavItemLink({ item }: { item: NavItem }) {
  return (
    <NavLink to={item.to} end={item.end} className={item.cta ? 'nav-link nav-link--cta' : 'nav-link'}>
      <span className="nav-link__icon">
        <Icon name={item.icon} size={item.cta ? 18 : 22} />
      </span>
      {item.label}
    </NavLink>
  )
}

/** Ferramentas do protótipo (tela de Usuários), só em desenvolvimento com VITE_DEMO_MODE=true. Não troca identidade. */
function DemoBar() {
  const { state, actions } = useDemo()
  return (
    <div className="demo-bar">
      <p className="demo-bar__text">
        <strong>Modo protótipo (dev).</strong> A tela de Usuários ainda é fictícia e fica só nesta aba.
      </p>
      <label>
        <input
          type="checkbox"
          checked={state.simulateFailure}
          onChange={(event) => actions.setSimulateFailure(event.target.checked)}
        />
        Simular falha ao salvar
      </label>
    </div>
  )
}

const SHOW_DEMO_BAR = import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE === 'true'

export function AppLayout() {
  return (
    <AuthGate>
      <AuthenticatedApp />
    </AuthGate>
  )
}

function AuthenticatedApp() {
  const profile = useProfile()
  const user = useMemo<User>(
    () => ({ id: profile.id, name: profile.name, email: profile.email, role: profile.role, sectorId: profile.sectorId, active: profile.active }),
    [profile],
  )
  return (
    <DemoProvider user={user} sectorName={profile.sectorName}>
      <Shell />
    </DemoProvider>
  )
}

function Shell() {
  const { signOut } = useAuth()
  const profile = useProfile()
  const online = useOnline()
  const { pathname } = useLocation()
  const demoScreen = pathname.startsWith('/usuarios')

  const isManager = profile.role === 'gestor'
  const sidebar = isManager ? MANAGER_SIDEBAR : [{ items: STAFF_NAV }]
  const bottom = isManager ? MANAGER_NAV : STAFF_NAV

  return (
    <div className="shell">
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      {SHOW_DEMO_BAR ? <DemoBar /> : null}
      <div className="layout">
        <nav className="sidebar" aria-label="Navegação principal">
          <div className="sidebar__brand">
            <img src="/favicon.svg" alt="" width={28} height={28} />
            OS ARENA
          </div>
          {sidebar.map((section, i) => (
            <div key={section.group ?? i} style={{ display: 'grid', gap: 2 }}>
              {section.group ? <p className="sidebar__group">{section.group}</p> : null}
              {section.items.map((item) => (
                <NavItemLink key={item.to} item={item} />
              ))}
            </div>
          ))}
          <div className="sidebar__footer">
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Avatar name={profile.name} />
              <div style={{ minWidth: 0 }}>
                {profile.name}
                <small>{isManager ? 'Gestor' : `Funcionário de ${profile.sectorName ?? '—'}`}</small>
              </div>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" style={{ color: 'inherit', marginTop: 8 }} onClick={() => signOut()}>
              <Icon name="logout" size={18} />
              Sair
            </button>
          </div>
        </nav>
        <main id="conteudo" className="main" tabIndex={-1}>
          {online ? null : (
            <div className="page" style={{ marginBottom: 16 }}>
              <OfflineNotice online={online} />
            </div>
          )}
          {demoScreen ? (
            <div className="page" style={{ marginBottom: 16 }}>
              <p className="banner banner--info" role="note">
                Tela de demonstração: a lista de usuários abaixo ainda é fictícia e fica só nesta aba. OS, setores, categorias e
                locais já usam o banco.
              </p>
            </div>
          ) : null}
          <Outlet />
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Navegação principal">
        {bottom.map((item) => (
          <NavItemLink key={item.to} item={item} />
        ))}
      </nav>
      <PwaUpdatePrompt />
    </div>
  )
}
