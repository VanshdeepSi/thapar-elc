import RotatingLogo from './components/RotatingLogo'
import { gallery, leaders, learningAreas, portalUrl } from './content'

export default function App() {
  return (
    <>
      <a className="skip-link" href="#about">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a
            className="institution-link"
            href="https://www.thapar.edu/"
            aria-label="Thapar Institute of Engineering and Technology"
          >
            <img
              src="/images/thapar-logo.png"
              alt="Thapar Institute of Engineering & Technology"
              width="612"
              height="107"
            />
          </a>
          <nav aria-label="Main navigation">
            <a href="#about">About ELC</a>
            <a href={`${portalUrl}/activities`}>Activities</a>
            <a className="register-link" href={`${portalUrl}/signin?tab=signup`}>
              Register
            </a>
            <a className="button-link" href={`${portalUrl}/signin`}>
              Sign in
            </a>
          </nav>
        </div>
      </header>
      <main id="home">
        <div className="hero" aria-labelledby="page-title">
          <h1 id="page-title" className="visually-hidden">
            Experiential Learning Centre, TIET, Patiala
          </h1>
          <RotatingLogo />
          <p className="hero-description">Hands-on, multidisciplinary engineering at Thapar.</p>
          <a className="hero-link" href="#about">
            Learn about ELC
          </a>
        </div>
        <article id="about" className="reading-page" aria-labelledby="about-title">
          <h2 id="about-title">About the centre</h2>
          <div className="introduction">
            <p>
              The Experiential Learning Centre (ELC) at Thapar Institute of Engineering &amp;
              Technology, Patiala, connects engineering theory with hands-on practice.
            </p>
            <p>
              The centre provides interdisciplinary infrastructure to take projects from concept to
              working prototype. Students work across industrial automation, autonomous robotics and
              applied artificial intelligence, supported by faculty-led research and industry
              mentorship.
            </p>
          </div>
          <figure className="centre-photographs">
            <div className="photo-row">
              {gallery.map((photo) => (
                <img
                  key={photo.src}
                  src={photo.src}
                  alt={photo.alt}
                  width="400"
                  height="266"
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </div>
            <figcaption>Hands-on learning and collaboration at ELC, TIET.</figcaption>
          </figure>
          <h2>Learning at ELC</h2>
          <p className="body-copy">
            The centre brings together students, faculty and industry experts across these areas.
          </p>
          <dl className="learning-areas">
            {learningAreas.map((area) => (
              <div className="learning-area" key={area.title}>
                <dt>{area.title}</dt>
                <dd>{area.description}</dd>
              </div>
            ))}
          </dl>
          <p className="portal-links">
            <a href={`${portalUrl}/teams`}>Explore student teams</a>
            <a href={`${portalUrl}/activities`}>View activities and proofs</a>
          </p>
          <h2 className="leadership-heading">Leadership and mentorship</h2>
          <div className="leadership">
            {leaders.map((leader) => (
              <div className="leader" key={leader.name}>
                <img
                  src={leader.photo}
                  alt={leader.name}
                  width="88"
                  height="104"
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: leader.photoPosition }}
                />
                <div className="leader-details">
                  <h3>{leader.name}</h3>
                  <p className="leader-role">{leader.role}</p>
                  <p className="leader-department">{leader.department}</p>
                  <p className="leader-specialisation">{leader.specialisation}</p>
                  <a href={`mailto:${leader.email}`}>{leader.email}</a>
                </div>
              </div>
            ))}
          </div>
          <p className="portal-note">
            Already part of ELC? <a href={`${portalUrl}/signin`}>Sign in to the portal</a> to access
            your teams and activities. <a href={`${portalUrl}/verify`}>Verify a credential</a>{' '}
            through the portal’s credential ledger.
          </p>
        </article>
      </main>
      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <p className="footer-name">Experiential Learning Centre (ELC)</p>
            <address>
              Thapar Institute of Engineering and Technology
              <br />
              Bhadson Road, Patiala, Punjab – 147004
            </address>
          </div>
          <p className="copyright">
            © {new Date().getFullYear()} TIET ELC Portal. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  )
}
