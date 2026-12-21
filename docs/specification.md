# ResumePilot — V1 specification

Status: implemented and deployed to [GitHub Pages](https://joskraps.github.io/ResumePilot/). The current resume and cover letter use the owner-approved content and layouts.

## 1. Objective

Maintain a single YAML career profile and generate a shareable, static professional resume and independent cover letter. Recruiters can read the documents on GitHub Pages, select a visual or ATS-friendly resume view, download text-selectable PDFs, or print through their browser. The documents prioritize accessibility, portability and applicant tracking system (ATS) text extraction.

## 2. User journeys

1. Edit `Config/config.yaml` as career information changes.
2. Use `npm run dev` to inspect the updated HTML in the local preview.
3. Use `npm run check` for TypeScript validation and `npm run build` to validate the configuration, generate the static pages and build the PDFs.
4. Use `npm run preview` to inspect the existing production artifacts, including downloads.
5. Push approved changes to `main` and monitor the GitHub Actions deployment.
6. Open the online resume, switch between Two-column and ATS layout, or download either resume PDF. Open the cover letter separately to read, download or print it.
7. Verify the public HTML, links, PDF content and page counts after deployment.

## 3. Functional requirements

| ID | Requirement |
| --- | --- |
| FR-01 | Read `Config/config.yaml` at build time, validate it and normalize the data before rendering. |
| FR-02 | Render name, title, optional contact links, Summary, Work Experience, Skills and Education, plus populated optional Certifications, Spoken Languages and Awards sections. Order employment and education from newest to oldest by end date and then start date, with ongoing entries first. |
| FR-03 | Render an optional configurable cover letter using shared author/contact information and independently editable recipient, date, greeting, paragraphs and closing. |
| FR-04 | Generate complete static HTML at `index.html` and, when configured, `cover-letter/index.html`. Both documents remain readable without client JavaScript. |
| FR-05 | Provide keyboard-accessible document navigation and a Two-column / ATS layout toggle that changes the resume's presentation on the same page without duplicating content. Provide direct PDF downloads in the production build. |
| FR-06 | Provide print-specific styling. Native resume printing uses the single-column ATS format, and the cover letter prints independently. Hide interface controls in all printed documents. |
| FR-07 | Provide local development, build, check and preview commands and a GitHub Actions deployment workflow. |
| FR-08 | Report actionable configuration validation errors and prevent invalid output from being deployed. |
| FR-09 | Generate text-selectable US Letter PDFs for the ATS resume, visual resume and configured cover letter. Verify bundled font loading, expected headings, ATS text content and the absence of toolbar text. The regression suite checks the actual generated Letter PDFs for complete configured content and current page counts. |
| FR-10 | For the current approved career content, retain two pages in each resume PDF and one page in the cover letter. Preserve complete career content when future changes require different pagination. |

## 4. Configuration contract

`Config/config.yaml` is the source of truth. The build uses a typed Zod schema. Name, title and professional summary are required nonempty strings. Optional contact values and section arrays can be omitted. Array items have their own required fields where applicable.

| Field | Document use |
| --- | --- |
| name, title | Resume identity and shared cover-letter sender |
| email, phone, city, state | Optional public contact and location information |
| summary | Professional summary |
| profiles | Public links using name, optional userName and HTTP/HTTPS URL. Decorative icons are selected from the profile name. The legacy icon field is ignored. |
| work | Company, position, startDate, optional endDate, optional summary and highlight bullets |
| education | Institution, area, startDate, optional endDate and optional institution URL. The optional studyType is accepted by the schema, while the displayed qualification comes from area. |
| skills | Category names and keyword lists, in YAML order |
| certifications | Certification name, optional issuer, date and HTTP/HTTPS URL |
| languages | Language name and optional fluency |
| awards | Title, date, awarder and optional summary, ordered newest first |
| coverLetter | Optional author-edited letter content described below |
| birthDate, portraitImage, bannerImage, qrCodeImage | Legacy source fields excluded from the generated HTML and PDFs |

The current profile has 87 skill entries across twelve categories: Core Strengths, Software Architecture & Design, Programming Languages, Frameworks & Libraries, Databases & Data Access, Software Development Practices, Cloud & Infrastructure, DevOps & CI/CD, Testing & Quality Engineering, Observability & Monitoring, Application Security and Technical Leadership. The ordering prioritizes senior and lead software engineering roles, with core strengths and architecture first. The renderer accepts arbitrary authored category names and keyword lists.

### Cover letter

```yaml
coverLetter:
  date: ""
  recipient:
    name: ""
    company: ""
  greeting: "Dear Hiring Manager,"
  paragraphs: []
  closing: "Sincerely,"
```

The sender comes from the shared profile. A nonempty paragraphs array enables the cover-letter route, navigation and PDF. An absent letter or empty paragraphs array omits them and logs guidance in the development/build process. Empty optional date and recipient fields are omitted. Greeting and closing have defaults.

### Validation and normalization

- Required strings and individual highlight, keyword and paragraph strings are nonempty after trimming.
- Email and phone are optional but validated when supplied. Public HTTP/HTTPS URLs must not contain embedded credentials. Empty skill categories are omitted.
- Accepted date strings include quoted ISO dates, year-month precision and existing M/D/YYYY values. An empty or omitted end date displays as Present. A supplied end date must be on or after the start date. Dates display as abbreviated month and year. The legacy zero-day award form remains accepted as month-only precision for backward compatibility.
- Optional section arrays default to empty arrays, and empty sections are omitted. React renders authored content as escaped text.
- The GitHub repository is public. The source YAML remains publicly accessible, and unused private legacy values should be removed from the source. Previously committed values remain in Git history. The owner reviews source content before publishing.

## 5. Visual and print design

The name and smaller professional title are stacked and left aligned. On the visual resume, that identity block and contact details occupy the left column alongside the Summary. Skills and Work Experience start aligned below this row. The left sidebar contains categorized skills, education, certifications, awards and spoken languages. The wider right column contains Summary and Work Experience.

Contact links display decorative email, phone, LinkedIn and GitHub icons alongside visible text. The ATS PDF suppresses the icons and retains selectable, linear contact text. The cover letter shares the stacked identity and contact style, with a subtle divider and spaced signature.

The resume toolbar switches between Two-column and ATS layout without navigating or duplicating content. The default desktop view is two-column. The ATS screen view and narrow-screen layout follow single-column document reading order.

### Design tokens

| Token | Value |
| --- | --- |
| Canvas | #F1F3F5 |
| Paper | #FFFFFF |
| Primary text | #20262E |
| Secondary text | #485360 |
| Link and interactive accent | #214F75 |
| Rule | #D0D5DB |

Use bundled Carlito regular and bold, followed by Calibri, Arial and Helvetica. On-screen body text is approximately 16 px, with a compact ATS view. The desktop visual document is centered at a maximum width of 1,050 px, and the letter and ATS screen view use a maximum width of 8.5 inches. Keep content left aligned with restrained section rules, visible focus states and responsive controls.

```text
[ Resume | Cover letter ]     [ Two-column | ATS layout ] [ ATS PDF | Resume PDF | Print ATS PDF ]

   NAME                             Summary
   Professional title               Professional overview
   Location, email, phone
   LinkedIn, GitHub

   Skills                           Work Experience
   Categorized skill lists          Position, company, dates
                                    • Achievements
   Education
   Certifications
   Awards
   Spoken Languages
```

### Print formats

| Format | Body text | Margins | Pagination and layout |
| --- | --- | --- | --- |
| ATS resume | 10 pt, 1.2 line spacing | 0.5 inch | Single column, inline skill categories and education metadata. Jobs may continue across pages. |
| Visual resume | 10.5 pt primary body, 10 pt sidebar | 0.5 inch | Two columns, education dates beneath each institution, complete employment entries where practical. |
| Cover letter | 11 pt, 1.35 line spacing | 1 inch | Single document with compact 9.25 pt contact metadata, divider and signature. |

Generated PDFs use US Letter. Browser-native printing also permits user-selected paper formats such as A4. Printed names use 20 pt, professional titles 12 pt and section headings approximately 11.5–12 pt. Remove the toolbar, page chrome and decorative screen background from print. Use normal document flow, keep headings with their following content, protect individual bullets and emphasize documented quantitative achievements. The ATS print layout uses compact section, skill and entry spacing to accommodate the three current credentials without reducing type size or margins. The current PDF baseline is two pages for each resume and one for the cover letter. Future approved changes can flow to additional pages if required to retain all content and readable typography.

## 6. Architecture and output

- React, TypeScript, Vite, Tailwind CSS and shadcn/ui with Base UI. The package lockfile defines the current compatible versions.
- Vite's configuration calls `src/config.ts` to parse YAML and validate with Zod, then uses React server rendering to generate both HTML entry points when applicable. The dev watcher regenerates pages when YAML changes.
- `src/document.tsx` defines the shared identity, contact, semantic resume and letter components. Lucide and Font Awesome brand icons are rendered as decorative SVGs.
- `src/styles.css` contains the shared design tokens, bundled Carlito fonts and screen/print layouts.
- `src/client.ts` provides progressive enhancement for the layout toggle and print buttons. The document text has no client-side data dependency.
- Build assets and links are project-relative, including the nested cover-letter route. `scripts/pdf.mjs` serves the built site under `/ResumePilot/` and uses Playwright Chromium to generate tagged US Letter PDFs. PDF text extraction uses pdf-parse.
- The build verifies that both bundled font weights load, expected headings are present, ATS headings are in document order, expected ATS semantic text is present and print toolbar text is absent. Page counts are reported. `scripts/regression.mjs` exercises isolated configuration fixtures and the current production output through `npm run test:regression`. Additional visual review and live URL checks are performed when publishing.
- The static application requires no backend, database, runtime YAML fetch or third-party runtime service.

| Production path | Output |
| --- | --- |
| `dist/index.html` | Resume with on-page layout toggle |
| `dist/resume.pdf` | ATS single-column PDF |
| `dist/resume-columns.pdf` | Visual two-column PDF |
| `dist/cover-letter/index.html` | Optional cover letter |
| `dist/cover-letter/cover-letter.pdf` | Optional cover-letter PDF |
| `dist/assets/` | Bundled CSS, JavaScript and fonts |

GitHub Actions installs dependencies and Chromium, runs `npm run test:regression` (which includes the production build), and publishes the generated `dist/` directory only after the regression suite succeeds. Build and deployment use separate jobs with deployment permissions scoped to the deployment job. Actions are pinned to verified commit SHAs, and Dependabot checks npm and Actions dependencies weekly. The workflow runs on pushes to `main` and supports manual workflow dispatch. GitHub Pages is configured to use GitHub Actions. The live site is [joskraps.github.io/ResumePilot](https://joskraps.github.io/ResumePilot/).

## 7. Acceptance criteria and verification status

The verified items below describe the current implementation and completed publication checks. Recheck affected criteria after content or layout changes.

- [x] Career content edits in YAML appear in rebuilt and published documents.
- [x] Current production HTML contains complete documents and can be read without client JavaScript. The PDF generator processes pages with JavaScript disabled.
- [x] Employment history appears newest first, with ongoing roles clearly labeled.
- [x] Both documents are directly accessible on GitHub Pages, including the nested cover-letter URL, relative assets and PDF links.
- [x] The desktop ATS layout toggle works and preserves the same document content. Keyboard activation and active button state have been verified.
- [x] Generated US Letter PDFs contain the selected document, with no clipped content, overlap, trailing blank pages or toolbar text in the final visual review.
- [x] The published ATS PDF contains all current career content, with selectable text and logical section order.
- [x] Both published resume PDFs contain two pages and the cover-letter PDF contains one page. The visual resume keeps all five current employment entries intact.
- [x] Current public contact text remains selectable, and the final education dates and cover-letter contact row have been visually verified.
- [x] Local commands, artifact paths, live links and deployment steps are documented in the README.
- [x] Isolated invalid-configuration fixture builds fail with field-specific errors for missing name, invalid email or profile URL, invalid start or reversed end date, and an empty letter paragraph. Failed builds produce no deployable fixture output.
- [x] Minimal and empty-section fixtures omit optional sections, stale cover-letter HTML/PDF artifacts, navigation and private legacy field values. A short configured resume and cover letter each generate one page in both Letter and A4 print formats.
- [x] The current resume in both layouts and the cover letter render at 320 px without horizontal overflow. Keyboard activation switches the ATS layout while preserving the same content.
- [x] Current Chromium A4 print output preserves the complete resume content across two pages in both layouts and the cover letter across one page. The final A4 pages and narrow-screen headers were visually reviewed without clipping or overlap. The repeatable regression command passed on the current profile and is required before Pages deployment.

- [x] Generated Letter artifacts are checked for complete configured content, expected page counts and absence of controls.
- [x] Credential-bearing URLs and malformed phones fail validation, empty skill groups are omitted, and regression subprocesses have bounded execution and cleanup.
- [x] Build and deployment use scoped permissions and pinned actions, with weekly automated dependency updates.

ATS compatibility is a design and verification target. Actual processing and ranking vary between ATS vendors.

## 8. Decisions and future scope

| Topic | V1 decision |
| --- | --- |
| Template | One reverse-chronological resume rendered as two on-page layouts and two PDFs |
| Editing | Manual YAML editing with local development preview |
| Cover letter | One optional authored letter sharing career identity |
| PDF export | Independent native browser print actions and generated PDF downloads |
| Public contact data | Render the supported contact fields and review all values in the public source YAML before publishing |
| Page length | Two pages per current resume and one page for the letter, with readable typography and no content truncation |
| Targeting | Owner edits the summary, skills and letter for each opportunity. Multiple variants remain outside V1. |
| Hosting | Active public GitHub Pages project site, deployed by GitHub Actions from `main` |

## 9. Maintenance workflow

1. Agree on content or design changes with the owner and update the affected specification requirements.
2. Apply approved changes to YAML or the implementation, keeping the career source independent of rendering logic.
3. Run TypeScript checks and the production build. Run `npm run test:regression` when configuration, responsive layout or printing changes. Verify the impacted HTML layouts, downloadable PDFs and content checks.
4. Commit and push approved changes when publishing is requested. Monitor Actions to completion and validate the live documents.
5. If deployment fails after a successful artifact upload and a retry encounters duplicate Pages artifacts, dispatch a fresh workflow run for the intended branch.
