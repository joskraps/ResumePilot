# ResumePilot — Agent instructions

## Project purpose

ResumePilot generates a personal resume and cover letter from `Config/config.yaml`. It publishes static HTML, a two-column visual resume PDF, a single-column ATS resume PDF and an independent cover-letter PDF through GitHub Pages.

## Spec-driven development

- Use the [project specification](docs/specification.md) as the product contract. Update the affected requirements and acceptance criteria before implementing behavior changes.
- Record consequential architecture and design decisions, assumptions and unresolved questions in the specification.
- Implement in small, independently verifiable slices. Keep the specification, configuration contract, implementation and verification aligned.
- Prefer simple typed code, meaningful names and existing components. Keep career data out of component source code.
- Validate the production build and the acceptance criteria affected by each change.

## Technical direction

- Use the project's locked, mutually compatible React, Vite, TypeScript, Tailwind CSS and shadcn/ui dependencies. Commit the dependency lockfile when dependencies change.
- Generate complete semantic HTML at build time with React. The published document content must remain readable with JavaScript disabled. Client JavaScript handles the on-page layout toggle and print action.
- Keep YAML parsing, Zod schema validation and normalization at build time. Use `Config/config.yaml` as the single source of career data.
- Support GitHub Pages project-subpath hosting with relative assets and links. The application is a static site without a backend, database, authentication or required third-party runtime services.
- Use the installed frontend-design and shadcn skills for relevant interface changes. Use shadcn for interactive controls and semantic document markup for resume and letter content.

## Resume design and ATS rules

- Maintain the approved responsive two-column resume, single-column ATS view and independent cover-letter layout. The resume toolbar switches the on-page layout without duplicating document content.
- Stack the professional title directly below the name. On the visual resume, place the Summary alongside the identity and contact block, and align Skills and Work Experience beneath that row.
- Maintain reverse-chronological employment, clear headings, left-aligned text and standard achievement bullets. Preserve relevant keywords and documented measurable accomplishments.
- Use bundled Carlito, with Calibri, Arial and Helvetica fallbacks. Retain the blue-accented on-screen hierarchy and restrained section rules.
- Both current resume PDFs target two US Letter pages with 0.5-inch margins. Use 10 pt ATS body text with 1.2 line spacing and 10.5 pt primary visual body text. The cover letter targets one US Letter page with 1-inch margins and 11 pt body text.
- Keep visual employment entries together where practical. Allow ATS employment entries to continue across pages while protecting job headings and individual bullets. Never truncate career content or reduce body text below 10 pt merely to force a page count.
- In visual layouts, stack education dates beneath the institution. In the ATS format, keep education metadata and skill keywords inline. Keep the cover letter contact row together when space allows.
- Use decorative email, phone, LinkedIn and GitHub icons alongside visible, selectable contact text. Hide the icons in ATS print. Avoid layout tables, skill meters, icon-only contact information, essential text in headers/footers and rasterized body text.
- Native resume printing uses the ATS print layout. The two-column resume PDF is generated separately by the build.

## Data and editorial approval

- Preserve the existing configuration and extend its schema deliberately. Never fabricate credentials, metrics, employment history or cover-letter claims.
- When asked to review or recommend editorial improvements, propose the wording and wait for the owner's approval before replacing career history, skills, professional summary or cover-letter content. Apply explicitly approved edits directly.
- Render only explicitly supported public-facing fields. Exclude birth date, unused image fields and private targeting notes from generated documents and assets.
- The repository is public, so the YAML source itself remains publicly accessible. Review source values before publishing changes.
- Fail generation with actionable field-specific errors when supplied content is invalid. Omit empty optional sections and the cover-letter route when no letter paragraphs are configured.

## Verification and publishing

- Run `npm run check` and use `npm run build` to verify TypeScript, generate the static pages and regenerate all configured PDFs.
- Confirm the ATS and two-column resumes retain all content and fit two pages for the current career history. Confirm the cover letter fits one page. If future approved content exceeds the available space, preserve the content and discuss any necessary layout or page-count adjustment.
- Verify actual PDF pagination, margins, headings, text selection and extraction, and absence of interface controls. The build additionally verifies bundled font loading and the ATS PDF's semantic text content.
- For layout changes, verify that document navigation and keyboard-accessible layout controls work, section alignment is preserved and the two resume views display the same content. Run `npm run test:regression` for changes to configuration validation, optional sections, responsive behavior or print formatting.
- GitHub Actions runs `npm run test:regression` before deploying `dist/` to GitHub Pages on pushes to `main`. A failing regression prevents publication. When publishing is requested, commit and push the approved changes, monitor the deployment and verify live HTML and PDF URLs against the intended content and page counts. If a failed retry creates duplicate Pages artifacts, start a fresh workflow run.
