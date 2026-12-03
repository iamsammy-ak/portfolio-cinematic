// What happened in each year on the clock, derived only from the dates in the
// content module. An entry is listed in every year its date range touches, with
// its own date string shown verbatim, so nothing is estimated.

import { experience, hackathons, education, leadership, certifications, clockYears } from '../content.js'

const LAST = clockYears[clockYears.length - 1]

/** 'Sep 2023 to Dec 2024' -> { start: 2023, end: 2024 }. "now" means the last year on the clock. */
export function parseSpan(date) {
  const found = (date.match(/\b(?:19|20)\d{2}\b/g) || []).map(Number)
  if (!found.length) return null
  const start = found[0]
  const end = /\bnow\b/i.test(date) ? LAST : found[found.length - 1]
  return { start, end: Math.max(start, end), open: /\bnow\b/i.test(date) }
}

const groups = [
  { key: 'work', label: 'Work', items: experience, withText: true },
  { key: 'hackathons', label: 'Hackathons', items: hackathons, withText: false },
  { key: 'study', label: 'Study', items: education, withText: true },
  { key: 'leadership', label: 'Leadership', items: leadership, withText: true },
  {
    key: 'certificates',
    label: 'Certificates',
    items: certifications.map(c => ({ date: c.date, title: c.name, org: c.issuer })),
    withText: false,
  },
]

function phaseOf(span, year) {
  if (span.start === span.end) return ''
  if (span.start === year) return 'began'
  if (span.end === year && !span.open) return 'concluded'
  return 'ongoing'
}

/** [{ year, groups: [{ key, label, entries: [{ title, org, date, phase, tags, text }] }], count }] */
export function buildYears() {
  return clockYears.map(year => {
    const yearGroups = groups
      .map(group => {
        const entries = group.items
          .map(item => ({ item, span: parseSpan(item.date) }))
          .filter(({ span }) => span && span.start <= year && year <= span.end)
          .map(({ item, span }) => {
            const phase = phaseOf(span, year)
            const fresh = span.start === year
            return {
              title: item.title,
              org: item.org,
              date: item.date,
              phase,
              fresh,
              tags: [item.place, item.tag].filter(Boolean),
              text: group.withText && fresh ? item.text : '',
            }
          })
          // What began this year leads; what carried over from earlier follows.
          .sort((a, b) => Number(b.fresh) - Number(a.fresh))
        return { key: group.key, label: group.label, entries }
      })
      .filter(group => group.entries.length)
    return { year, groups: yearGroups, count: yearGroups.reduce((n, g) => n + g.entries.length, 0) }
  })
}
