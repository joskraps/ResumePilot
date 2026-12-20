import { readFileSync } from "node:fs"
import { parse } from "yaml"
import { z } from "zod"

const text = z.string().trim().min(1)
const optionalText = z.string().trim().optional()
const webUrl = z.url().refine(value => /^https?:\/\//i.test(value), "Use an HTTP or HTTPS URL").refine(value => {
  try {
    const url = new URL(value)
    return !url.username && !url.password
  } catch { return false }
}, "URL must not contain embedded credentials")
const phone = z.string().trim().refine(value => !value || (/^\+?[\d().\s-]+$/.test(value) && value.replace(/\D/g, "").length >= 7 && value.replace(/\D/g, "").length <= 15), "Use a valid phone number").optional()
const optionalUrl = z.union([webUrl, z.literal("")]).optional()

function dateParts(value: string, allowLegacyZeroDay = false) {
  // The existing configuration uses US month/day/year dates and one legacy zero-day award date.
  const iso = /^(\d{4})-(\d{2})(?:-(\d{1,2}))?$/.exec(value)
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value)
  if (!iso && !us) return undefined
  const year = Number(iso ? iso[1] : us![3])
  const month = Number(iso ? iso[2] : us![1])
  const day = Number(iso ? iso[3] || 1 : us![2])
  if (year < 1000 || month < 1 || month > 12 || day < 0) return undefined
  if (day === 0 && (!iso || !allowLegacyZeroDay)) return undefined
  const date = new Date(Date.UTC(year, month - 1, day || 1))
  return date.getUTCMonth() === month - 1 ? date : undefined
}

const dateText = text.refine(value => dateParts(value) !== undefined, "Use YYYY-MM, YYYY-MM-DD or M/D/YYYY")
const endDate = z.union([dateText, z.literal("")]).optional()
const dated = z.object({ startDate: dateText, endDate })

const profileSchema = z.object({
  name: text,
  userName: optionalText,
  url: webUrl,
})
const workSchema = dated.extend({
  company: text,
  position: text,
  summary: optionalText,
  highlights: z.array(text).default([]),
})
const educationSchema = dated.extend({
  institution: text,
  area: text,
  studyType: optionalText,
  url: optionalUrl,
})
const coverLetterSchema = z.object({
  date: z.union([dateText, z.literal("")]).optional(),
  recipient: z.object({ name: optionalText, company: optionalText }).default({}),
  greeting: text.default("Dear Hiring Manager,"),
  paragraphs: z.array(text).default([]),
  closing: text.default("Sincerely,"),
})
const schema = z.object({
  name: text,
  title: text,
  email: z.union([z.email(), z.literal("")]).optional(),
  phone,
  city: optionalText,
  state: optionalText,
  summary: text,
  profiles: z.array(profileSchema).default([]),
  work: z.array(workSchema).default([]),
  education: z.array(educationSchema).default([]),
  certifications: z.array(z.object({ name: text, issuer: optionalText, date: endDate, url: optionalUrl })).default([]),
  skills: z.array(z.object({ name: text, keywords: z.array(text).default([]) })).default([]),
  languages: z.array(z.object({ name: text, fluency: optionalText })).default([]),
  awards: z.array(z.object({ title: text, date: text.refine(value => dateParts(value, true) !== undefined, "Use a valid date"), awarder: text, summary: optionalText })).default([]),
  coverLetter: coverLetterSchema.optional(),
})

export type ResumeConfig = z.infer<typeof schema>
export type CoverLetter = z.infer<typeof coverLetterSchema>

function newestFirst<T extends { startDate: string; endDate?: string }>(entries: T[]) {
  return [...entries].sort((a, b) => {
    const endA = a.endDate ? dateParts(a.endDate)!.getTime() : Infinity
    const endB = b.endDate ? dateParts(b.endDate)!.getTime() : Infinity
    return (endB - endA) || (dateParts(b.startDate)!.getTime() - dateParts(a.startDate)!.getTime())
  })
}

export function loadConfig(path: string): ResumeConfig {
  let source: unknown
  try {
    source = parse(readFileSync(path, "utf8"))
  } catch (error) {
    throw new Error(`Could not read Config/config.yaml: ${error instanceof Error ? error.message : String(error)}`)
  }
  const result = schema.safeParse(source)
  if (!result.success) {
    throw new Error("Invalid Config/config.yaml:\n" + result.error.issues
      .map(issue => `  ${issue.path.join(".")}: ${issue.message}`).join("\n"))
  }
  const data = result.data
  for (const [section, entries] of [["work", data.work], ["education", data.education]] as const) {
    entries.forEach((entry, index) => {
      if (entry.endDate && dateParts(entry.endDate)! < dateParts(entry.startDate)!) {
        throw new Error(`Invalid Config/config.yaml: ${section}.${index}.endDate must be on or after startDate`)
      }
    })
  }
  return {
    ...data,
    skills: data.skills.filter(group => group.keywords.length > 0),
    work: newestFirst(data.work),
    education: newestFirst(data.education),
    awards: [...data.awards].sort((a, b) => Number(dateParts(b.date, true)) - Number(dateParts(a.date, true))),
  }
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" })
    .format(dateParts(value, true))
}

export function formatRange(start: string, end?: string) {
  return `${formatDate(start)} – ${end ? formatDate(end) : "Present"}`
}


