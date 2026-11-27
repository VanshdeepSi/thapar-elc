import { Link } from 'react-router-dom'
import type { FacultyMember } from '../../data/faculty'
import { projects } from '../../data/content'
import SpotlightCard from '../ui/SpotlightCard'

export default function ProfileCard({
  member,
  featured = false,
  index = 0,
  suffix = '',
}: {
  member: FacultyMember
  featured?: boolean
  index?: number
  suffix?: string
}) {
  const count = projects.filter((project) =>
    project.facultyIds.some((id) => id === member.id),
  ).length
  return (
    <SpotlightCard
      id={`${featured ? 'leader' : 'person'}-${member.id}`}
      className={`identity-card ${featured ? `identity-featured identity-tone-0${index === 1 ? ' identity-photo-left' : ''}` : ''}`}
    >
      <Link
        className="identity-link"
        to={`/people/${member.id}${suffix}`}
        aria-label={`View profile: ${member.name}`}
      >
        {!featured && (
          <div className="identity-top">
            <span>{member.role}</span>
          </div>
        )}
        <div className="identity-main">
          <div className="identity-portrait">
            <img
              src={member.photo}
              alt=""
              width="140"
              height="170"
              loading="lazy"
              style={{ objectPosition: member.photoPosition }}
            />
          </div>
          <div className="identity-copy">
            <p className="identity-role">{featured ? member.role : member.designation}</p>
            <h3>{member.name}</h3>
            <p className="identity-department">{member.department}</p>
            {featured && <p className="identity-designation">{member.designation}</p>}
            {featured && <p className="identity-expertise">{member.specialisation}</p>}
          </div>
        </div>
        <div className="identity-bottom">
          <span>
            {count
              ? `${count} documented projects`
              : member.id === 'sharad-saxena'
                ? 'Centre coordination'
                : featured
                  ? ''
                  : 'Department coordinator'}
          </span>
          <span className="identity-open">
            View profile <span aria-hidden="true">↗</span>
          </span>
        </div>
      </Link>
    </SpotlightCard>
  )
}
