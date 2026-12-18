import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwind from "@tailwindcss/vite"
import { renderToStaticMarkup } from "react-dom/server"
import { createElement } from "react"
import { Document, type DocumentKind } from "./src/document.tsx"
import { loadConfig } from "./src/config.ts"

const configPath = resolve("Config/config.yaml")
const resumePath = resolve("index.html")
const letterPath = resolve("cover-letter/index.html")

function generate(production: boolean) {
  const config = loadConfig(configPath)
  const hasLetter = Boolean(config.coverLetter?.paragraphs.length)
  function render(kind: DocumentKind) {
    const label = kind === "resume" ? "Resume" : "Cover Letter"
    return "<!doctype html>" + renderToStaticMarkup(
      createElement("html", { lang: "en" },
        createElement("head", null,
          createElement("meta", { charSet: "utf-8" }),
          createElement("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }),
          createElement("title", null, `${config.name} | ${label}`),
          createElement("link", { rel: "stylesheet", href: "/src/styles.css" }),
        ),
        createElement("body", null,
          createElement(Document, { config, kind, production }),
          createElement("script", { type: "module", src: "/src/client.ts" }),
        ),
      )
    )
  }
  writeFileSync(resumePath, render("resume"))
  if (hasLetter) {
    mkdirSync(resolve("cover-letter"), { recursive: true })
    writeFileSync(letterPath, render("cover-letter"))
  } else {
    rmSync(letterPath, { force: true })
    console.info("Cover letter omitted. Add coverLetter.paragraphs to Config/config.yaml to generate it.")
  }
  return hasLetter
}

export default defineConfig(({ command, isPreview }) => {
  const hasLetter = isPreview ? false : generate(command === "build")
  return {
    base: "./",
    plugins: [
      react(),
      tailwind(),
      {
        name: "resume-config",
        configureServer(server) {
          server.watcher.add(configPath)
          server.watcher.on("change", path => {
            if (resolve(path) !== configPath) return
            try {
              generate(false)
              server.ws.send({ type: "full-reload" })
            } catch (error) {
              server.config.logger.error(String(error))
              server.ws.send({ type: "error", err: { message: String(error), stack: "" } })
            }
          })
        },
      },
    ],
    resolve: { alias: { "@": resolve("src") } },
    build: {
      rollupOptions: {
        input: hasLetter ? [resumePath, letterPath] : [resumePath],
      },
    },
  }
})



