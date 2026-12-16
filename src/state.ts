import { CARDS } from './game'

type Lang = 'en' | 'zh'
type RecordBook = { stars: number; best: number; cards: number[] }
interface Save {
  lang: Lang
  sound: boolean
  taught: boolean
  records: RecordBook[]
}

const key = 'hidden-goat.v1'
const empty = (): Save => ({
  lang: 'en',
  sound: true,
  taught: false,
  records: Array.from({ length: 5 }, () => ({ stars: 0, best: 0, cards: [] })),
})

function load() {
  const data = empty()
  try {
    const prev = JSON.parse(localStorage.getItem(key) || '{}')
    if (prev.lang === 'zh') data.lang = 'zh'
    data.sound = prev.sound !== false
    data.taught = prev.taught === true
    for (const [i, rec] of data.records.entries()) {
      const old = prev.records?.[i]
      if (!old) continue
      if ([1, 2, 3].includes(old.stars)) rec.stars = old.stars
      if (Number.isFinite(old.best) && old.best > 0 && old.best <= 60000) rec.best = old.best
      rec.cards = Array.from({ length: CARDS }, (_, j) => j).filter(
        (j) => Array.isArray(old.cards) && old.cards.includes(j),
      )
    }
  } catch {
    /* Private browsing may block persistent storage. */
  }
  return data
}
export const save = load()
export function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(save))
  } catch {
    /* Keep session progress. */
  }
}

export type Copy = readonly [string, string]
export function t(en: string, zh: string) {
  return save.lang === 'zh' ? zh : en
}
export const loc = (pair: Copy) => t(...pair)
export const collected = () => save.records.reduce((n, r) => n + r.cards.length, 0)
export const next = () =>
  Math.max(
    0,
    save.records.findIndex((r) => !r.stars),
  )
