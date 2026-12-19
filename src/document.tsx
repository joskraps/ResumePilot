import type { ReactNode } from "react"
import { Mail, Phone, ExternalLink } from "lucide-react"
import { faGithub, faLinkedinIn } from "@fortawesome/free-brands-svg-icons"
import { Button, buttonVariants } from "./components/ui/button.tsx"
import { formatDate, formatRange, type CoverLetter, type ResumeConfig } from "./config.ts"

export type DocumentKind = "resume" | "cover-letter"

function ProfileIcon({ name }: { name: string }) {
  const brand = name.toLowerCase() === "linkedin" ? faLinkedinIn
    : name.toLowerCase() === "github" ? faGithub : undefined
  if (!brand) return <ExternalLink aria-hidden="true" focusable="false" />
  const [width, height, , , path] = brand.icon
  return (
    <svg viewBox={`0 0 ${width} ${height}`} fill="currentColor" aria-hidden="true" focusable="false">
      {Array.isArray(path) ? path.map((segment, index) => <path key={index} d={segment} />) : <path d={path} />}
    </svg>
  )
}

function Contact({ config }: { config: ResumeConfig }) {
  const location = [config.city, config.state].filter(Boolean).join(", ")
  return (
    <div className="contact">
        {location && <span>{location}</span>}
        {config.email && <a href={`mailto:${config.email}`}><Mail aria-hidden="true" focusable="false" />{config.email}</a>}
        {config.phone && <a href={`tel:${config.phone.replace(/[^+\d]/g, "")}`}><Phone aria-hidden="true" focusable="false" />{config.phone}</a>}
        {config.profiles.map(profile => (
          <a key={profile.url} href={profile.url}><ProfileIcon name={profile.name} />{profile.name}{profile.userName ? `: ${profile.userName}` : ""}</a>
        ))}
    </div>
  )
}

function Identity({ config, showContact = true }: { config: ResumeConfig; showContact?: boolean }) {
  return (
    <header className="identity">
      <div className="identity-heading">
        <h1>{config.name}</h1>
        <p className="title">{config.title}</p>
      </div>
      {showContact && <Contact config={config} />}
    </header>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="resume-section"><h2>{title}</h2>{children}</section>
}

function Highlight({ text }: { text: string }) {
  const metrics = /(\b\d[\d,]*(?:\.\d+)?\s+\(\d+(?:\.\d+)?%\)|\b\d+(?:\.\d+)?%|\b(?:millions|billions|thousands) of (?:daily )?transactions\b)/gi
  return <>{text.split(metrics).map((part, index) => index % 2 === 1 ? <strong key={index}>{part}</strong> : part)}</>
}

function Resume({ config }: { config: ResumeConfig }) {
  return (
    <>
      <div className="resume-intro">
        <div className="resume-identity">
          <Identity config={config} showContact={false} />
          <Contact config={config} />
        </div>
        <Section title="Summary"><p>{config.summary}</p></Section>
      </div>
      <div className="resume-columns">
      <div className="resume-primary">
      {config.work.length > 0 && (
        <Section title="Work Experience">
          {config.work.map((work, index) => (
            <article className="entry work-entry" key={index}>
              <h3>{work.position}</h3>
              <p className="meta work-meta"><strong>{work.company}</strong><span>{formatRange(work.startDate, work.endDate)}</span></p>
              {work.summary && <p>{work.summary}</p>}
              {work.highlights.length > 0 && <ul>{work.highlights.map((highlight, i) => <li key={i}><Highlight text={highlight} /></li>)}</ul>}
            </article>
          ))}
        </Section>
      )}
      </div>
      <aside className="resume-sidebar" aria-label="Skills and qualifications">
      {config.skills.length > 0 && (
        <Section title="Skills">
          <div className="skills">
            {config.skills.map((skill, index) => (
              <div className="skill-group" key={index}>
                <h3>{skill.name}</h3>
                <p>{skill.keywords.join(", ")}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
      {config.education.length > 0 && (
        <Section title="Education">
          {config.education.map((education, index) => (
            <article className="entry" key={index}>
              <h3>{education.area}</h3>
              <p className="meta education-meta">
                {education.url ? <a href={education.url}>{education.institution}</a> : education.institution}
                <span className="education-separator">{" | "}</span><span className="education-dates">{formatRange(education.startDate, education.endDate)}</span>
              </p>
            </article>
          ))}
        </Section>
      )}
      {config.certifications.length > 0 && (
        <Section title="Certifications">
          {config.certifications.map((certification, index) => (
            <article className="entry" key={index}>
              <h3>{certification.url ? <a href={certification.url}>{certification.name}</a> : certification.name}</h3>
              {(certification.issuer || certification.date) && (
                <p className="meta">{[certification.issuer, certification.date && formatDate(certification.date)].filter(Boolean).join(" | ")}</p>
              )}
            </article>
          ))}
        </Section>
      )}
      {config.awards.length > 0 && (
        <Section title="Awards">
          {config.awards.map((award, index) => (
            <article className="entry" key={index}>
              <h3>{award.title}</h3>
              <p className="meta">{award.awarder} | {formatDate(award.date)}</p>
              {award.summary && <p>{award.summary}</p>}
            </article>
          ))}
        </Section>
      )}
      {config.languages.length > 0 && (
        <Section title="Spoken Languages">
          <ul>{config.languages.map((language, index) => <li key={index}>{language.name}{language.fluency && ` — ${language.fluency}`}</li>)}</ul>
        </Section>
      )}
      </aside>
      </div>
    </>
  )
}

function Letter({ config, letter }: { config: ResumeConfig; letter: CoverLetter }) {
  return (
    <>
      <Identity config={config} />
      <section className="letter" aria-label="Cover letter">
        {(letter.date || letter.recipient.name || letter.recipient.company) && (
          <div className="recipient">
            {letter.date && <div>{formatDate(letter.date)}</div>}
            {letter.recipient.name && <div>{letter.recipient.name}</div>}
            {letter.recipient.company && <div>{letter.recipient.company}</div>}
          </div>
        )}
        <p>{letter.greeting}</p>
        {letter.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        <div className="closing"><p>{letter.closing}</p><p className="signature">{config.name}</p></div>
      </section>
    </>
  )
}

export function Document({ config, kind, production }: {
  config: ResumeConfig
  kind: DocumentKind
  production: boolean
}) {
  const isResume = kind === "resume"
  const hasLetter = Boolean(config.coverLetter?.paragraphs.length)
  return (
    <>
      <header className={isResume ? "toolbar resume-toolbar" : "toolbar"}>
        <nav aria-label="Documents">
          <a href={isResume ? "./" : "../"} aria-current={isResume ? "page" : undefined}>Resume</a>
          {hasLetter && <a href={isResume ? "./cover-letter/" : "./"} aria-current={!isResume ? "page" : undefined}>Cover letter</a>}
        </nav>
        <div className="actions">
          {isResume && (
            <div className="layout-control" role="group" aria-label="Resume layout" data-layout-control hidden>
              <Button variant="outline" size="sm" data-layout="visual" aria-controls="resume-document" aria-pressed="true">Two-column</Button>
              <Button variant="outline" size="sm" data-layout="ats" aria-controls="resume-document" aria-pressed="false">ATS layout</Button>
            </div>
          )}
          {production && isResume && (
            <>
              <a className={buttonVariants({ variant: "outline" })} href="./resume.pdf" download>ATS PDF</a>
            </>
          )}
          {production && <a className={buttonVariants()} href={isResume ? "./resume-columns.pdf" : "./cover-letter.pdf"} download>{isResume ? "Resume PDF" : "Download PDF"}</a>}
          <Button variant="outline" data-print hidden>{isResume ? "Print ATS PDF" : "Print / Save PDF"}</Button>
        </div>
      </header>
      <main id={isResume ? "resume-document" : undefined} className={isResume ? "document resume-document" : "document letter-document"} aria-label={isResume ? "Resume" : "Cover letter"}>
        {isResume ? <Resume config={config} /> : <Letter config={config} letter={config.coverLetter!} />}
      </main>
    </>
  )
}
