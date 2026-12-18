import { Link } from 'react-router'
import { formatAge } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { PriorityLabel, StatusBadge } from '../../components/ui'
import type { WorkOrderSummary } from './api'

export function WorkOrderCard({ wo, showSector = true }: { wo: WorkOrderSummary; showSector?: boolean }) {
  return (
    <li>
      <Link to={`/os/${wo.code}`} className={`wo-card wo-card--${wo.status}`}>
        <div className="wo-card__top">
          <span className="wo-card__code">{wo.code}</span>
          <StatusBadge status={wo.status} />
        </div>
        <h3 className="wo-card__title">{wo.title}</h3>
        <div className="wo-card__meta">
          <PriorityLabel priority={wo.priority} />
          {showSector ? (
            <span>
              <Icon name="layers" size={14} />
              {wo.sectorName}
            </span>
          ) : null}
          <span>
            <Icon name="pin" size={14} />
            {wo.locationName}
          </span>
          <span>
            <Icon name="clock" size={14} />
            <time dateTime={wo.createdAt}>{formatAge(wo.createdAt)}</time>
          </span>
        </div>
      </Link>
    </li>
  )
}
