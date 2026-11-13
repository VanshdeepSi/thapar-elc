import { Link } from 'react-router-dom'
import PageFrame from '../../components/layout/PageFrame'
import SourceNote from '../../components/ui/SourceNote'
import { useState } from 'react'
import { leaders } from '../../data/content'

const enquiryTopics = [
  {
    label: 'General enquiry',
    subject: '',
    guidance: 'Tell us a little about yourself and how the centre can help.',
  },
  {
    label: 'Activities & learning',
    subject: 'ELC activity enquiry',
    guidance: 'Include your course, semester and the activity you are interested in.',
  },
  {
    label: 'Project collaboration',
    subject: 'ELC project collaboration',
    guidance:
      'Share your organisation, the problem you want to explore and your proposed timeline.',
  },
  {
    label: 'Workspace visit',
    subject: 'ELC workspace visit',
    guidance: 'Mention your preferred date, group size and the workspace you would like to visit.',
  },
]
export default function ContactPage() {
  const [topic, setTopic] = useState(0)
  return (
    <PageFrame
      name="Contact"
      title="Start a conversation."
      intro="Have a question about learning at ELC, a project idea or a potential collaboration? Connect with the centre’s leadership."
    >
      <section className="enquiry-routing" aria-labelledby="enquiry-heading">
        <div>
          <p className="centre-kicker">Make a connection</p>
          <h2 id="enquiry-heading">What brings you to ELC?</h2>
        </div>
        <div>
          <div className="enquiry-options" role="group" aria-label="Enquiry topic">
            {enquiryTopics.map((item, index) => (
              <button
                key={item.label}
                aria-pressed={topic === index}
                onClick={() => setTopic(index)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p role="status">{enquiryTopics[topic].guidance}</p>
        </div>
      </section>
      <section className="contact-grid" aria-label="Centre contacts">
        {leaders.map((leader) => (
          <article className="contact-person" key={leader.id}>
            <div className="contact-person-header">
              <img
                src={leader.photo}
                alt={leader.name}
                width="72"
                height="86"
                style={{ objectPosition: leader.photoPosition }}
              />
              <p className="centre-kicker">{leader.role}</p>
            </div>
            <h2>{leader.name}</h2>
            <p>{leader.department}</p>
            <Link className="contact-profile-link" to={`/people/${leader.id}`}>
              Faculty profile ↗
            </Link>
            <a
              className="contact-email"
              href={`mailto:${leader.email}${enquiryTopics[topic].subject ? `?subject=${encodeURIComponent(enquiryTopics[topic].subject)}` : ''}`}
            >
              {leader.email}
              <span aria-hidden="true">↗</span>
            </a>
          </article>
        ))}
      </section>
      <section className="contact-location centre-section">
        <div>
          <p className="centre-kicker">Find us</p>
          <h2>
            On campus.
            <br />
            Open to possibilities.
          </h2>
          <address>
            Experiential Learning Centre
            <br />
            Thapar Institute of Engineering and Technology
            <br />
            Bhadson Road, Patiala
            <br />
            Punjab, India · 147004
          </address>
          <a
            className="centre-text-link"
            href="https://www.google.com/maps/search/?api=1&query=Thapar+Institute+of+Engineering+and+Technology+Patiala"
          >
            View campus on Google Maps ↗
          </a>
        </div>
        <div className="contact-visit">
          <h3>Before you visit</h3>
          <p>
            Email the centre to confirm the relevant workspace, equipment access and availability.
            Include your course or organisation and a short description of what you would like to
            work on.
          </p>
          <h3>Looking for an activity?</h3>
          <p>
            The activity directory lists the learning objectives, equipment and faculty for each
            documented activity.
          </p>
          <Link className="centre-text-link" to="/activities">
            Find your activity ↗
          </Link>
        </div>
      </section>
      <SourceNote>
        Leadership email addresses: <a href="https://elc-portal.pages.dev/">public ELC portal</a>.
        Centre and campus details: supplied ELC centre brief.
      </SourceNote>
    </PageFrame>
  )
}
