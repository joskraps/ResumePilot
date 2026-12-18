# ResumePilot

Generate your resume and cover letter from `Config/config.yaml` as static HTML and downloadable PDFs. See the [project specification](docs/specification.md).

## Local development

Use a recent Node.js release (Node 24 LTS or newer).

```sh
npm ci
npx playwright install chromium
npm run dev
```

Edit the YAML to update the resume, contact information and cover letter. Empty optional sections are omitted. Set coverLetter.paragraphs to an empty list to omit the cover letter from publication.

## Generate and preview

```sh
npm run build
npm run preview
```

The dist directory contains the responsive resume, the optional cover letter, a two-column visual resume PDF, a single-column ATS resume PDF and a cover-letter PDF generated from their print styles. Preview the build, review the documents and use Print / Save PDF for browser-specific settings.

## Publish

The GitHub Actions workflow builds and deploys dist when changes are pushed to main. In the repository settings, select Pages and choose GitHub Actions as the source. The site will be available at https://joskraps.github.io/ResumePilot/.

Review the public contact information and cover letter before publishing.

