# ResumePilot — Agent instructions

## Project purpose

ResumePilot generates a personal resume and cover letter from `Config/config.yaml` as a static website suitable for GitHub Pages and browser-based PDF export.

## Spec-driven development

- Use [the project specification](docs/specification.md) as the product contract. Before implementation, update the relevant requirements and acceptance criteria when behavior changes.
- Record consequential architecture and design decisions in the specification, including assumptions and unresolved questions.
- Implement in small, independently verifiable slices. Keep the specification, configuration contract, implementation and verification aligned.
- Prefer simple typed code, meaningful names and existing components. Keep career data out of component source code.
- Validate the production build and the acceptance criteria affected by each change.

## Technical direction

- Use the latest stable mutually compatible React, Vite, TypeScript, Tailwind CSS and shadcn/ui releases at implementation time. Commit the dependency lockfile.
- Generate complete, semantic HTML at build time with React. The published documents must be readable with JavaScript disabled.
- Keep YAML parsing, schema validation and normalization at build time. Use a single career data source at the exact path `Config/config.yaml`.
- Support GitHub Pages project-subpath hosting. Do not introduce a server, database, authentication or required third-party runtime services.
- Use the installed frontend-design and shadcn skills when designing or implementing the interface. Use shadcn for interactive controls and native semantic document markup for resume and letter content.

## Resume design rule

Prioritize ATS readability, accurate content and recruiter scanning. Use a responsive two-column desktop resume with categorized skill sidebar and a separate single-column ATS print layout; maintain reverse-chronological experience with clear headings (Summary, Work Experience, Skills, Education), left-aligned text, standard bullets for accomplishments, a bundled professional font (Carlito, with Calibri, Arial and Helvetica fallbacks), 10–12 pt print body text and larger name and headings. Target 1-inch print margins, allowing 0.5–1 inch when justified by the document. Aim for one page where practical and two pages for extensive experience, allowing natural pagination when necessary. Lead with relevant qualifications, use truthful role-specific keywords and preserve measurable achievements supplied by the author. Avoid layout tables, skill meters, decorative graphics, icon-only contact details, headers or footers containing essential information, and rasterized text in printable documents. Use functional or hybrid formats only if a future specification explicitly calls for them. Cover letters must follow the same legibility and print principles, with an independent print path.

## Data and publishing

- Preserve the existing YAML and extend its schema deliberately. Never fabricate credentials, metrics, employment history or cover-letter claims.
- Publish only explicitly supported public-facing fields. Exclude birth date, unused image fields and private targeting notes from generated HTML and assets.
- Fail generation with actionable field-specific errors when supplied content is invalid. Omit empty optional sections.
- Keep resume and cover letter independently addressable and printable.
- Verify actual print/PDF output, including selectable text, text extraction order, page breaks, margins and the absence of interface controls.

