import type { ReactNode } from 'react'

export interface MastheadHeroImage {
  src: string
  alt: string
  objectPosition?: string
}

/** A shared editorial opening, supporting full-bleed photographic heroes matching /about and /infrastructure. */
export default function SectionMasthead({
  name,
  title,
  intro,
  heroImage,
  children,
}: {
  name: string
  title: ReactNode
  intro: string
  heroImage?: MastheadHeroImage
  children?: ReactNode
}) {
  const isTeamPage = name === 'Our Team'

  if (heroImage) {
    return (
      <header className="section-masthead section-masthead--photo">
        <div className="masthead-photo-inner">
          <div className="masthead-photo-copy">
            <p className="masthead-photo-kicker">{name}</p>
            <h1>{title}</h1>
            <p className="masthead-intro">{intro}</p>
            {children && <div className="masthead-photo-actions">{children}</div>}
          </div>
          <figure className="masthead-photo-frame">
            <img
              src={heroImage.src}
              alt={heroImage.alt}
              className="masthead-photo-img"
              loading="eager"
              decoding="async"
              style={heroImage.objectPosition ? { objectPosition: heroImage.objectPosition } : undefined}
            />
          </figure>
        </div>
      </header>
    )
  }

  return (
    <header className={`section-masthead ${isTeamPage ? 'team-section-masthead' : ''}`}>
      <div className="masthead-layout">
        <div className="masthead-copy">
          {isTeamPage ? (
            <div className="team-masthead-title">
              <img src="/images/mlsc.png" alt="MLSC logo" className="team-masthead-logo" />
              <h1>{title}</h1>
            </div>
          ) : (
            <h1>{title}</h1>
          )}

          <p className="masthead-intro">{intro}</p>
          {children}
        </div>

        {!isTeamPage && (
          <div className={`masthead-drawing drawing-${name.toLowerCase()}`} aria-hidden="true">
            <svg viewBox="0 0 280 180" fill="none">
              <path className="drawing-guide" d="M20 90h240M140 15v150M25 25h230v130H25z" />
              {name === 'Infrastructure' ? (
                <g className="drawing-orbit">
                  <path d="M57 42h166v96H57zM112 42v96M170 42v96M57 104h55M170 76h53" />
                  {Array.from({ length: 4 }, (_, row) => (
                    <g key={row}>
                      {Array.from({ length: 2 }, (_, col) => (
                        <rect
                          key={col}
                          x={124 + col * 21}
                          y={53 + row * 20}
                          width="12"
                          height="9"
                        />
                      ))}
                    </g>
                  ))}
                  <path d="M57 155h166M57 151v8m166-8v8" className="drawing-guide" />
                  <path d="M112 88h58" stroke="var(--red)" strokeWidth="2" />
                </g>
              ) : name === 'Publications' ? (
                <g className="drawing-orbit">
                  <path
                    d="m75 44 91-19 46 101-91 19zM68 58l91-19 46 101-91 19"
                    className="drawing-guide"
                  />
                  <path d="M87 35h104v114H87zM102 56h72M102 63h43M102 113h72M102 122h60M102 132h40" />
                  <rect x="102" y="78" width="28" height="23" />
                  <path d="m140 99 10-13 11 6 13-15" stroke="var(--red)" strokeWidth="1.5" />
                </g>
              ) : name === 'News' ? (
                <g className="drawing-orbit">
                  <path
                    d="M45 130h190M45 130V39M85 130V99M125 130V76M166 130V86M208 130V49"
                    className="drawing-guide"
                  />
                  <path d="m45 117 40-18 40-23 41 10 42-37" strokeWidth="1.4" />
                  <circle cx={45} cy={117} r="4" className="drawing-node" />
                  <circle cx={85} cy={99} r="4" className="drawing-node" />
                  <circle cx={125} cy={76} r="4" className="drawing-node" />
                  <circle cx={166} cy={86} r="4" className="drawing-node" />
                  <circle cx={208} cy={49} r="4" className="drawing-node" />
                </g>
              ) : name === 'Contact' ? (
                <g className="drawing-orbit">
                  <circle cx="140" cy="90" r="15" />
                  <circle cx="140" cy="90" r="7" className="drawing-hub" />
                  <path d="M111 61a41 41 0 0 0 0 58m58-58a41 41 0 0 1 0 58M95 45a64 64 0 0 0 0 90m90-90a64 64 0 0 1 0 90M79 29a87 87 0 0 0 0 122m122-122a87 87 0 0 1 0 122" />
                </g>
              ) : name === 'Projects' ? (
                <g className="drawing-orbit">
                  <path d="m140 25 66 32-66 32-66-32zm-66 32v27l66 32 66-32V57M140 89v27M74 107l66 32 66-32M74 122l66 32 66-32" />
                  <path d="M74 84v38m66-6v38m66-70v38" className="drawing-guide" />
                  <circle cx="140" cy="57" r="5" className="drawing-hub" />
                </g>
              ) : (
                <g className="drawing-orbit">
                  <ellipse cx="140" cy="90" rx="96" ry="36" transform="rotate(-30 140 90)" />
                  <ellipse cx="140" cy="90" rx="96" ry="36" transform="rotate(30 140 90)" />
                  <circle cx="140" cy="90" r="57" />
                  <path d="M79 120 140 90 204 60M140 90v49" />
                  <circle cx="140" cy="90" r="7" className="drawing-hub" />
                  <circle cx="79" cy="120" r="4" className="drawing-node" />
                  <circle cx="204" cy="60" r="4" className="drawing-node" />
                </g>
              )}
              <path
                className="drawing-ticks"
                d="M20 20v10m-5-5h10m230-5v10m-5-5h10M20 150v10m-5-5h10m230-5v10m-5-5h10"
              />
            </svg>
            <span>Ideas meet practice.</span>
          </div>
        )}
      </div>
    </header>
  )
}
