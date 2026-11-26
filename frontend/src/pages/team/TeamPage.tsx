import PageFrame from '../../components/layout/PageFrame'
import './team.css'

const teamBatches = [
  {
    year: '2028',
    members: [
      { id: 'member-01', name: 'Ojasvi Jain', initials: 'OJ' },
      { id: 'member-02', name: 'Abhinav Kumar Singh', initials: 'AK' },
    ],
  },
  {
    year: '2029',
    members: [
      { id: 'member-03', name: 'Athrv', initials: 'A' },
      { id: 'member-04', name: 'Maatrik Aggarwal', initials: 'MA' },
      { id: 'member-05', name: 'Sanwra', initials: 'S' },
      { id: 'member-06', name: 'Shaurya Kochhar', initials: 'SK' },
      { id: 'member-07', name: 'Trishitaa Sharma', initials: 'TS' },
      { id: 'member-08', name: 'Vanshdeep Singh', initials: 'VS' },
    ],
  },
]

export default function TeamPage() {
  return (
    <PageFrame
      name="Our Team"
      title="The team behind ELC."
      intro="Meet the people who help turn ideas into hands-on engineering experiences."
    >
      <div className="team-directory">
        {teamBatches.map((batch) => (
          <section className="team-batch" key={batch.year} aria-labelledby={`batch-${batch.year}`}>
            <div className="team-batch-heading">
              <span className="team-batch-kicker">Batch of</span>
              <h2 id={`batch-${batch.year}`} className="team-batch-year">
                {batch.year.split('').map((digit, index) => (
                  <span key={index} className={digit === '8' ? 'team-year-eight' : ''}>
                    {digit}
                  </span>
                ))}
              </h2>
            </div>

            <div className={`team-card-grid team-card-grid-${batch.year}`}>
              {batch.members.map((member) => (
                <article className="team-member-card" key={member.id}>
                  <div className="team-card-topbar">
                    <span className="team-card-mark" aria-hidden="true">
                      E
                    </span>
                    <span>Experiential Learning Centre</span>
                    <span className="team-card-topbar-mark" aria-hidden="true" />
                  </div>

                  <div className="team-card-content">
                    <div
                      className="team-member-avatar"
                      aria-label={`Placeholder for ${member.name}`}
                    >
                      {member.initials}
                    </div>
                    <div className="team-member-details">
                      <span className="team-detail-label">Name</span>
                      <h3>{member.name}</h3>
                      <span className="team-detail-label team-batch-label">Batch</span>
                      <p>{batch.year}</p>
                    </div>
                  </div>

                  <div className="team-card-social" aria-label="LinkedIn profile to be added later">
                    <span className="team-linkedin-mark" aria-hidden="true">
                      in
                    </span>
                    <span>LinkedIn profile</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PageFrame>
  )
}
