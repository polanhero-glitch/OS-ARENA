import { NavLink, Navigate, Outlet, useNavigate } from 'react-router'
import { useDemo } from './demo-store'
import { useLookup } from './use-lookup'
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

function DemoBar() {
  const { state, currentUser, actions } = useDemo()
  const lookup = useLookup()
  const navigate = useNavigate()
  const managers = state.users.filter((u) => u.role === 'gestor')
  const staff = state.users.filter((u) => u.role === 'funcionario')

  return (
    <div className="demo-bar">
      <p className="demo-bar__text">
        <strong>Protótipo com dados fictícios.</strong> Trocar de perfil aqui não é controle de segurança.
      </p>
      <label>
        Ver como
        <select
          value={currentUser?.id ?? ''}
          onChange={(event) => {
            actions.login(event.target.value)
            navigate('/')
          }}
        >
          <optgroup label="Gestores">
            {managers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Funcionários">
            {staff.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({lookup.sector(u.sectorId)})
              </option>
            ))}
          </optgroup>
        </select>
      </label>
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

export function AppLayout() {
  const { currentUser, actions } = useDemo()
  const lookup = useLookup()
  const online = useOnline()

  if (!currentUser) return <Navigate to="/login" replace />

  const isManager = currentUser.role === 'gestor'
  const sidebar = isManager ? MANAGER_SIDEBAR : [{ items: STAFF_NAV }]
  const bottom = isManager ? MANAGER_NAV : STAFF_NAV

  return (
    <div className="shell">
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <DemoBar />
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
              <Avatar name={currentUser.name} />
              <div style={{ minWidth: 0 }}>
                {currentUser.name}
                <small>{isManager ? 'Gestor' : `Funcionário de ${lookup.sector(currentUser.sectorId)}`}</small>
              </div>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" style={{ color: 'inherit', marginTop: 8 }} onClick={actions.logout}>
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
