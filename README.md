# ResumePilot

ResumePilot generates a personal resume and cover letter from one YAML file, `Config/config.yaml`. It publishes complete static HTML and downloadable, text-selectable PDFs through GitHub Pages.

## Live documents

| Document | Current output |
| --- | --- |
| [Online resume](https://joskraps.github.io/ResumePilot/) | Two-column and single-column ATS views |
| [ATS resume PDF](https://joskraps.github.io/ResumePilot/resume.pdf) | 2 pages |
| [Visual resume PDF](https://joskraps.github.io/ResumePilot/resume-columns.pdf) | 2 pages |
| [Online cover letter](https://joskraps.github.io/ResumePilot/cover-letter/) | Independent document |
| [Cover letter PDF](https://joskraps.github.io/ResumePilot/cover-letter/cover-letter.pdf) | 1 page |

Use the Two-column / ATS layout control to switch views in the browser. The ATS PDF and Resume PDF buttons download their respective formats. Print ATS PDF opens the browser print dialog using the single-column layout. The cover letter has its own download and print actions.

## Local development

Use Node.js 24 LTS or a newer compatible release.

```sh
npm ci
npx playwright install chromium
npm run dev
```

Edit `Config/config.yaml` to update career information, contact links, categorized skills, and the cover letter. The development server reloads when that file changes. Empty optional sections are omitted. Set `coverLetter.paragraphs` to an empty list to omit the cover letter route.

## Generate and preview

```sh
npm run check
npm run build
npm run preview
```

- `npm run check` runs the TypeScript compiler without emitting files.
- `npm run build` validates the configuration, generates static HTML, bundles assets, and produces the PDFs with Playwright Chromium.
- `npm run preview` serves the existing production build, including its PDF downloads.

Run `npm run test:regression` to rebuild and check isolated invalid and minimal YAML fixtures, optional-section and cover-letter omission, narrow-screen keyboard navigation and overflow, and Letter/A4 print content and pagination. Temporary fixture builds leave the career configuration untouched.

Production artifacts are generated in `dist/`.

| Path | Purpose |
| --- | --- |
| `index.html` | Resume and layout toggle |
| `resume.pdf` | Single-column ATS resume |
| `resume-columns.pdf` | Visual two-column resume |
| `cover-letter/index.html` | Cover letter, when configured |
| `cover-letter/cover-letter.pdf` | Cover letter PDF, when configured |
| `assets/` | Bundled CSS, JavaScript and fonts |

The build checks bundled font loading, PDF headings, selectable text, toolbar exclusion and the presence of resume content in the ATS PDF. The regression suite validates the actual generated Letter PDFs for current page counts, content and toolbar exclusion. Review actual page layouts before publishing changes. The current career history fits two pages in both resume PDFs and one page in the cover letter.

## Publish

GitHub Pages is enabled on the public [ResumePilot repository](https://github.com/joskraps/ResumePilot/) with GitHub Actions as the deployment source. Pushing changes to `main` triggers the [build and deploy workflow](.github/workflows/pages.yml), which installs dependencies and Chromium, runs `npm run test:regression` to build and validate the documents and deploys `dist/` in a separate, permission-scoped job only after the suite passes. Dependabot checks npm and Actions dependencies weekly.

The workflow can also be launched manually from the repository's Actions tab. If a failed deployment retry reports duplicate `github-pages` artifacts, start a fresh workflow run for the same branch.

After deployment, verify the public site and PDF downloads, including the ATS content and page count.

The source repository is public. Review all values in `Config/config.yaml` before pushing, Unused private legacy fields have been removed from the current YAML. Earlier values may remain in Git history.

See the [project specification](docs/specification.md) for the configuration contract, design and verification criteria.
