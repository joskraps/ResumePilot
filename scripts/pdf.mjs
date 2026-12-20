import { preview } from "vite"
import { chromium } from "playwright"
import { readFile, stat } from "node:fs/promises"
import { PDFParse } from "pdf-parse"

const site = await preview({
  configFile: false,
  base: "/ResumePilot/",
  preview: { host: "127.0.0.1", port: 0 },
})
const address = site.httpServer.address()
const base = `http://127.0.0.1:${address.port}/ResumePilot/`
let browser

function normalizeText(text) {
  return text.replace(/-\s*\r?\n\s*/g, "-").replace(/\s+/g, " ").trim()
}

try {
  browser = await chromium.launch()
  const page = await browser.newPage({ javaScriptEnabled: false })
  const documents = [
    { route: "", target: "dist/resume.pdf" },
    { route: "", target: "dist/resume-columns.pdf", columns: true },
  ]
  if (await stat("dist/cover-letter/index.html").catch(() => null)) {
    documents.push({ route: "cover-letter/", target: "dist/cover-letter/cover-letter.pdf" })
  }
  for (const document of documents) {
    const response = await page.goto(base + document.route)
    if (!response?.ok()) throw new Error(`Could not load ${document.route || "resume"}`)
    await page.emulateMedia({ media: "print" })
    await page.evaluate(async () => {
      await document.fonts.ready
      const fonts = await Promise.all([document.fonts.load("400 11pt Carlito"), document.fonts.load("700 11pt Carlito")])
      if (fonts.some(faces => !faces.length || faces.some(face => face.status !== "loaded"))) {
        throw new Error("The bundled Carlito font could not be loaded")
      }
    })
    const expectedText = await page.locator("main h1, main h2, .skill-group h3").allTextContents()
    if (document.columns) await page.locator("body").evaluate(body => body.classList.add("column-print"))
    const isAts = !document.route && !document.columns
    const expectedContent = isAts
      ? await page.locator("main h1, main h2, main h3, main .contact > *, main p, main li")
          .evaluateAll(elements => elements.map(element => element.innerText.trim()).filter(Boolean))
      : []
    await page.pdf({ path: document.target, format: "Letter", printBackground: false, tagged: true })
    const parser = new PDFParse({ data: await readFile(document.target) })
    try {
      const result = await parser.getText()
      let position = 0
      for (const heading of expectedText) {
        const found = result.text.indexOf(heading, document.columns ? 0 : position)
        if (found === -1) throw new Error(`PDF heading missing or out of order: ${heading}`)
        position = found + heading.length
      }
      if (isAts) {
        const normalized = normalizeText(result.text)
        for (const [index, content] of expectedContent.entries()) {
          if (!normalized.includes(normalizeText(content))) {
            throw new Error(`ATS PDF content missing at document text item ${index + 1}`)
          }
        }
      }
      if (result.text.includes("View ATS") || result.text.includes("Print / Save PDF") || result.text.includes("Print ATS PDF") || result.text.includes("Download PDF") || result.text.includes("Resume PDF") || result.text.includes("ATS layout") || result.text.includes("Two-column") || result.text.includes("ATS PDF")) {
        throw new Error(`PDF text check failed for ${document.target}`)
      }
      console.log(`Generated ${document.target} (${result.total} page(s), selectable text verified)`)
    } finally {
      await parser.destroy()
    }
  }
} finally {
  await browser?.close()
  await new Promise(resolve => site.httpServer.close(resolve))
}
