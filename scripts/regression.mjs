import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cp, mkdir, mkdtemp, readFile, realpath, rm, stat, writeFile } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"
import { PDFParse } from "pdf-parse"
import { preview } from "vite"
import { parse, stringify } from "yaml"

const project = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), ".."))
const vite = join(project, "node_modules", "vite", "bin", "vite.js")
const base = "/ResumePilot/"
const currentConfig = parse(await readFile(join(project, "Config", "config.yaml"), "utf8"))

const fixture = await mkdtemp(join(project, ".regression-"))

const shortConfig = {
  name: "Regression Candidate",
  title: "Software Engineer",
  summary: "Builds maintainable applications.",
  work: [{ company: "Example Company", position: "Software Engineer", startDate: "2024-01", highlights: ["Developed a testable application."] }],
  birthDate: "1901-01-01",
  portraitImage: "private-portrait.png",
  bannerImage: "private-banner.png",
  qrCodeImage: "private-qr.png",
  coverLetter: { paragraphs: ["I am interested in software engineering opportunities."] },
}

function runNode(args, cwd) {
  const result = spawnSync(process.execPath, args, { cwd, encoding: "utf8", timeout: 120_000 })
  if (result.error) throw result.error
  return result
}

function requireSuccessful(result, label) {
  assert.equal(result.status, 0, `${label}\n${result.stdout}\n${result.stderr}`)
}

async function writeConfig(config) {
  await writeFile(join(fixture, "Config", "config.yaml"), stringify(config))
}

async function exists(path) {
  try {
    await stat(path)
    return true
  } catch (error) {
    if (error.code === "ENOENT") return false
    throw error
  }
}

async function buildFixture(config) {
  await writeConfig(config)
  requireSuccessful(runNode([vite, "build"], fixture), "Fixture HTML build failed")
  requireSuccessful(runNode(["scripts/pdf.mjs"], fixture), "Fixture PDF build failed")
}

function normalize(text) {
  return text.replace(/-\s*\r?\n\s*/g, "-").replace(/\s+/g, " ").trim()
}

function resumeContent(config) {
  return [
    config.name, config.title, config.summary, config.email, config.phone,
    ...(config.profiles ?? []).map(profile => profile.userName),
    ...(config.work ?? []).flatMap(work => [work.company, work.position, work.summary, ...work.highlights ?? []]),
    ...(config.skills ?? []).flatMap(group => [group.name, ...group.keywords ?? []]),
    ...(config.education ?? []).map(education => education.area),
    ...(config.certifications ?? []).map(certification => certification.name),
    ...(config.awards ?? []).flatMap(award => [award.title, award.summary]),
    ...(config.languages ?? []).flatMap(language => [language.name, language.fluency]),
  ].filter(Boolean)
}

async function verifyPdf(data, expectedContent, pages, label) {
  const parser = new PDFParse({ data })
  try {
    const result = await parser.getText()
    const text = normalize(result.text)
    assert.equal(result.total, pages, `${label} page count`)
    for (const [index, content] of expectedContent.entries()) {
      assert.ok(text.includes(normalize(content)), `${label} missing configured content item ${index + 1}`)
    }
    for (const page of result.pages) {
      assert.ok(page.text.trim(), `${label} contains an empty page`)
    }
    assert.doesNotMatch(text, /Print ATS PDF|Print \/ Save PDF|Download PDF|Resume PDF|ATS PDF|ATS layout|Two-column/)
    console.log(`PASS ${label}: ${pages} page(s), ${expectedContent.length} content checks`)
  } finally {
    await parser.destroy()
  }
}

async function withPreview(root, check) {
  const site = await preview({ configFile: false, root, base, preview: { host: "127.0.0.1", port: 0 } })
  const address = site.httpServer.address()
  try {
    await check(`http://127.0.0.1:${address.port}${base}`)
  } finally {
    await new Promise(done => site.httpServer.close(done))
  }
}

async function verifyNarrowView(url, browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 } })
  const expectNoOverflow = async label => {
    const width = await page.evaluate(() => ({
      viewport: innerWidth,
      document: document.documentElement.scrollWidth,
    }))
    assert.ok(width.document <= width.viewport, `${label} horizontal overflow: ${JSON.stringify(width)}`)
    console.log(`PASS ${label}: no horizontal overflow at 320px`)
  }
  try {
    assert.ok((await page.goto(url)).ok())
    await page.evaluate(() => document.fonts.ready)
    await expectNoOverflow("Responsive resume")
    const content = await page.locator("main").textContent()
    const ats = page.getByRole("button", { name: "ATS layout" })
    await ats.focus()
    await ats.press("Space")
    assert.equal(await ats.getAttribute("aria-pressed"), "true")
    assert.equal(await page.locator("main").textContent(), content)
    await expectNoOverflow("ATS screen view")
    await page.getByRole("button", { name: "Two-column" }).click()
    assert.equal(await ats.getAttribute("aria-pressed"), "false")
    assert.equal(await page.locator("main").textContent(), content)
    await page.getByRole("link", { name: "Cover letter" }).click()
    await page.evaluate(() => document.fonts.ready)
    await expectNoOverflow("Cover letter")
  } finally {
    await page.close()
  }
}

async function verifyPrintFormats(url, browser, config, resumePages, label, formats) {
  const resume = resumeContent(config)
  const letter = [config.name, config.title, ...config.coverLetter.paragraphs]
  const page = await browser.newPage({ javaScriptEnabled: false })
  try {
    await page.emulateMedia({ media: "print" })
    for (const format of formats) {
      for (const document of [
        { name: "ATS", route: "", content: resume, pages: resumePages },
        { name: "visual", route: "", content: resume, pages: resumePages, columns: true },
        { name: "cover letter", route: "cover-letter/", content: letter, pages: 1 },
      ]) {
        assert.ok((await page.goto(url + document.route)).ok(), `${label} ${document.name} route`)
        if (document.columns) {
          await page.locator("body").evaluate(element => element.classList.add("column-print"))
        }
        await page.evaluate(() => document.fonts.ready)
        const pdf = await page.pdf({ format, tagged: true, printBackground: false })
        await verifyPdf(pdf, document.content, document.pages, `${label} ${document.name} ${format}`)
      }
    }
  } finally {
    await page.close()
  }
}

let browser
try {
  await mkdir(join(fixture, "Config"))
  await mkdir(join(fixture, "scripts"))
  await cp(join(project, "src"), join(fixture, "src"), { recursive: true })
  for (const file of ["package.json", "tsconfig.json", "vite.config.ts", "scripts/pdf.mjs"]) {
    await cp(join(project, file), join(fixture, file))
  }

  for (const test of [
    { field: "name", mutate: config => { delete config.name } },
    { field: "phone", mutate: config => { config.phone = "invalid-phone" } },
    { field: "profiles.0.url", mutate: config => { config.profiles = [{ name: "Invalid", url: "https://user:password@example.com" }] } },
    { field: "email", mutate: config => { config.email = "invalid-email" } },
    { field: "profiles.0.url", mutate: config => { config.profiles = [{ name: "Invalid", url: "javascript:alert(1)" }] } },
    { field: "work.0.startDate", mutate: config => { config.work[0].startDate = "2026-02-30" } },
    { field: "work.0.endDate", mutate: config => { config.work[0].endDate = "2023-01" } },
    { field: "coverLetter.paragraphs.0", mutate: config => { config.coverLetter.paragraphs = [""] } },
  ]) {
    const config = structuredClone(shortConfig)
    test.mutate(config)
    await writeConfig(config)
    const result = runNode([vite, "build"], fixture)
    assert.notEqual(result.status, 0, `Invalid ${test.field} accepted`)
    const output = result.stdout + result.stderr
    assert.ok(output.includes(test.field), `Missing field-specific error for ${test.field}:\n${output}`)
    console.log(`PASS invalid configuration: ${test.field}`)
  }
  assert.equal(await exists(join(fixture, "dist")), false, "Invalid fixture produced deployment artifacts")

  await buildFixture(shortConfig)
  browser = await chromium.launch()
  await withPreview(fixture, async url => {
    await verifyPrintFormats(url, browser, shortConfig, 1, "One-page fixture", ["Letter", "A4"])
  })

  const empty = {
    name: shortConfig.name, title: shortConfig.title, summary: shortConfig.summary,
    birthDate: shortConfig.birthDate, portraitImage: shortConfig.portraitImage,
    bannerImage: shortConfig.bannerImage, qrCodeImage: shortConfig.qrCodeImage,
    profiles: [], work: [], education: [], skills: [{ name: "Empty category", keywords: [] }], certifications: [], awards: [], languages: [],
    coverLetter: { paragraphs: [] },
  }
  await buildFixture(empty)
  assert.equal(await exists(join(fixture, "dist", "cover-letter")), false, "Stale cover-letter artifacts")
  assert.equal(await exists(join(fixture, "cover-letter", "index.html")), false, "Stale source cover-letter entry")
  const html = await readFile(join(fixture, "dist", "index.html"), "utf8")
  for (const marker of [empty.birthDate, empty.portraitImage, empty.bannerImage, empty.qrCodeImage]) {
    assert.ok(!html.includes(marker), "Private legacy field leaked into output")
  }
  await withPreview(fixture, async url => {
    const page = await browser.newPage({ javaScriptEnabled: false })
    try {
      assert.ok((await page.goto(url)).ok())
      assert.deepEqual(await page.locator("main h2").allTextContents(), ["Summary"])
      assert.equal(await page.getByRole("link", { name: "Cover letter" }).count(), 0)
    } finally {
      await page.close()
    }
  })
  for (const name of ["resume.pdf", "resume-columns.pdf"]) {
    await verifyPdf(await readFile(join(fixture, "dist", name)), resumeContent({ ...empty, skills: [] }), 1, `Empty-section fixture ${name}`)
  }
  console.log("PASS empty optional sections, omitted cover letter and excluded private fields")

  await buildFixture({ name: empty.name, title: empty.title, summary: empty.summary })
  assert.equal(await exists(join(fixture, "dist", "cover-letter")), false, "Omitted letter generated artifacts")
  const minimal = await readFile(join(fixture, "dist", "index.html"), "utf8")
  assert.ok(!minimal.includes("cover-letter/"), "Omitted letter generated navigation")
  console.log("PASS minimal configuration with omitted optional fields")

  await withPreview(project, async url => {
    await verifyNarrowView(url, browser)
    await verifyPrintFormats(url, browser, currentConfig, 2, "Current career profile", ["A4"])
  })
  for (const [file, content, pages] of [
    ["resume.pdf", resumeContent(currentConfig), 2],
    ["resume-columns.pdf", resumeContent(currentConfig), 2],
    ["cover-letter/cover-letter.pdf", [currentConfig.name, currentConfig.title, ...currentConfig.coverLetter.paragraphs], 1],
  ]) {
    await verifyPdf(await readFile(join(project, "dist", file)), content, pages, `Generated Letter ${file}`)
  }
  console.log("All regression checks passed")
} finally {
  try {
    await browser?.close()
  } finally {
    const target = await realpath(fixture)
    assert.equal(dirname(target), project, "Unexpected regression fixture cleanup path")
    assert.ok(target.startsWith(join(project, ".regression-")), "Unexpected regression fixture name")
    await rm(target, { recursive: true, force: true })
  }
}
