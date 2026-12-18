import { Link } from 'react-router'
import { useCurrentUser } from '../../app/demo-store'
import { useAuth } from '../../app/auth'
import { Icon, type IconName } from '../../components/Icon'
import { PageHeader } from '../../components/ui'

const ITEMS: { to: string; label: string; icon: IconName; managerOnly?: boolean }[] = [
  { to: '/setores', label: 'Setores', icon: 'building', managerOnly: true },
  { to: '/usuarios', label: 'Usuários', icon: 'users', managerOnly: true },
  { to: '/categorias', label: 'Categorias', icon: 'tag', managerOnly: true },
  { to: '/locais', label: 'Locais', icon: 'pin', managerOnly: true },
  { to: '/perfil', label: 'Meu perfil e histórico', icon: 'user' },
]

export default function MorePage() {
  const me = useCurrentUser()
  const { signOut } = useAuth()
  const items = ITEMS.filter((i) => !i.managerOnly || me.role === 'gestor')

  return (
    <div className="page">
      <PageHeader title="Mais" subtitle={me.role === 'gestor' ? 'Cadastros básicos e conta' : 'Sua conta'} />
      <nav aria-label="Mais opções">
        <ul className="menu-list">
          {items.map((item) => (
            <li key={item.to}>
              <Link to={item.to}>
                <Icon name={item.icon} />
                {item.label}
              </Link>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => signOut()}>
              <Icon name="logout" />
              Sair
            </button>
          </li>
        </ul>
      </nav>
    </div>
  )
}
