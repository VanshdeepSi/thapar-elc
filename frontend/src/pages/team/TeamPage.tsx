import PageFrame from '../../components/layout/PageFrame'
import './team.css'

const teamBatches = [
  {
    year: '2028',
    members: [
      {
        id: 'member-01',
        name: 'Ojasvi Jain',
        photo: '/images/team/ojasvi-jain.jpg',
        linkedin: 'https://www.linkedin.com/in/ojasvi-jain-5950182a0/',
      },
      {
        id: 'member-02',
        name: 'Abhinav Kumar Singh',
        photo: '/images/team/abhinav-kumar-singh.jpg',
        linkedin: 'https://www.linkedin.com/in/bigboyaks/',
      },
    ],
  },
  {
    year: '2029',
    members: [
      {
        id: 'member-03',
        name: 'Athrv Aggarwal',
        photo: '/images/team/athrv.jpg',
        linkedin: 'https://www.linkedin.com/in/athrv-aggarwal',
      },
      {
        id: 'member-04',
        name: 'Maatrik Aggarwal',
        photo: '/images/team/maatrik-aggarwal.jpg',
        linkedin: 'https://www.linkedin.com/in/maatrik-agrawal/',
      },
      {
        id: 'member-05',
        name: 'Sanwra Watts',
        photo: '/images/team/sanwra-watts.jpg',
        linkedin: 'https://www.linkedin.com/in/sanwra-watts-9914b837a/',
      },
      {
        id: 'member-06',
        name: 'Shaurya Kochhar',
        photo: '/images/team/shaurya-kochhar.jpg',
        linkedin: 'https://www.linkedin.com/in/shaurya-kochhar/',
      },
      {
        id: 'member-07',
        name: 'Trishitaa Sharma',
        photo: '/images/team/trishitaa-sharma.jpg',
        linkedin: 'https://www.linkedin.com/in/trishitaa-sharma-5620063b8/',
      },
      {
        id: 'member-08',
        name: 'Vanshdeep Singh',
        photo: '/images/team/vanshdeep-singh.jpg',
        linkedin: 'https://www.linkedin.com/in/vanshdeepsi/',
      },
    ],
  },
]

function TeamMemberCard({
  member,
  year,
}: {
  member: (typeof teamBatches)[number]['members'][number]
  year: string
}) {
  const handleMouseMove = (event: React.MouseEvent<HTMLElement>) => {
    const card = event.currentTarget
    const rect = card.getBoundingClientRect()

    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height

    const rotateY = (x - 0.5) * 12
    const rotateX = (0.5 - y) * 12

    card.style.setProperty('--tilt-x', `${rotateX}deg`)
    card.style.setProperty('--tilt-y', `${rotateY}deg`)
  }

  const handleMouseLeave = (event: React.MouseEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty('--tilt-x', '0deg')
    event.currentTarget.style.setProperty('--tilt-y', '0deg')
  }

  return (
    <article
      className="team-member-card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="team-member-photo">
        <img
          src={member.photo}
          alt={member.name}
          onError={(event) => {
            event.currentTarget.style.display = 'none'
          }}
        />
        <span className="team-photo-placeholder" aria-hidden="true">
          {member.name
            .split(' ')
            .map((part) => part[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </span>
      </div>

      <div className="team-member-info">
        <h3>{member.name}</h3>
        <p className="team-member-role">TEAM MEMBER · BATCH {year}</p>

        <a
          className="team-member-linkedin"
          href={member.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${member.name}'s LinkedIn profile`}
        >
          <span className="team-linkedin-mark" aria-hidden="true">
            in
          </span>
          LinkedIn Profile
          <span className="team-linkedin-arrow" aria-hidden="true">
            ↗
          </span>
        </a>
      </div>
    </article>
  )
}

export default function TeamPage() {
  return (
    <PageFrame
      name="Our Team"
      title="The team behind ELC."
      intro="Meet the people who help turn ideas into hands-on engineering experiences."
    >
      <div className="team-directory">
        {teamBatches.map((batch) => (
          <section
            className={`team-batch team-batch-${batch.year}`}
            key={batch.year}
            aria-label={`Batch ${batch.year}`}
          >
            <div className={`team-card-grid team-card-grid-${batch.year}`}>
              {batch.members.map((member) => (
                <TeamMemberCard key={member.id} member={member} year={batch.year} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </PageFrame>
  )
}
