/**
 * Pure client-side chronological, astronomical, and physiological calculation
 * utilities anchored to birth date February 28, 2004.
 */

export interface BirthDate {
  year: number
  month: number
  day: number
}

export const BIRTH_DATE: BirthDate = {
  year: 2004,
  month: 2,
  day: 28,
}

export const DEFAULT_BIRTH_DATE_STR = '2004-02-28'
export const DEFAULT_BIRTH_TIME_STR = '00:00:00'

export interface BirthProfileInfo {
  fullDateLabel: string
  shortDateLabel: string
  shortMonthDay: string
  dayOfWeek: string
  dayOfYear: number
  daysInBirthYear: number
  birthYearPct: number
  isoWeek: string
  leapContext: string
  generation: string
  westernZodiac: string
  chineseZodiac: string
  birthstoneFlower: string
}

export type TimezoneOption = 'Africa/Nairobi' | 'local' | 'UTC'

export interface ZonedDateParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
  millisecond: number
  weekday: string
}

export interface ExactCalendarAge {
  years: number
  months: number
  days: number
  hours: number
  minutes: number
  seconds: number
  milliseconds: number
}

export interface PlanetaryAge {
  name: string
  orbitalDays: number
  age: number
  daysUntilNextBirthday: number
  nextBirthdayDate: Date
  accentColor: string
}

export interface MilestoneItem {
  id: string
  label: string
  category: 'days' | 'seconds' | 'hours' | 'minutes' | 'weeks' | 'years'
  targetDateMs: number
  achieved: boolean
  deltaMs: number // positive if achieved (elapsed), positive if upcoming (remaining)
}

export interface BirthdayRow {
  age: number
  year: number
  weekday: string
  isLeapYear: boolean
  status: 'past' | 'current' | 'upcoming'
}

export interface AgeTelemetry {
  nowMs: number
  birthMs: number
  birthDate: BirthDate
  isFutureBirth: boolean
  resolvedTimeZone: string
  birthParts: ZonedDateParts
  nowParts: ZonedDateParts
  profile: BirthProfileInfo
  exact: ExactCalendarAge
  decimalAge: number
  yearProgressPct: number
  lastBirthdayMs: number
  nextBirthdayMs: number
  nextBirthdayWeekday: string
  nextBirthdayAge: number
  untilNextBirthday: {
    days: number
    hours: number
    minutes: number
    seconds: number
  }
  sinceLastBirthdayDays: number
  halfBirthday: {
    nextDateMs: number
    daysUntil: number
    isPastThisCycle: boolean
  }
  totals: {
    milliseconds: number
    seconds: number
    minutes: number
    hours: number
    days: number
    weeks: number
    exactMonths: number
    approxMonths: number
    siderealDays: number
  }
  leapYearsLived: number[]
  planetary: PlanetaryAge[]
  lunar: {
    cyclesLived: number
    phaseFraction: number
    phaseName: string
    daysUntilFullMoon: number
  }
  cosmic: {
    sunOrbitKm: number
    earthRotations: number
    lightYearsTraveledFromBirthSignal: number
    lightKmFromBirthSignal: number
  }
  physiology: {
    heartbeats: number
    breaths: number
    blinks: number
    sleepHours: number
    sleepYears: number
  }
  milestones: MilestoneItem[]
  birthdayTable: BirthdayRow[]
  isoDuration: string
  julianDayAtBirth: number
}

const MS_PER_SECOND = 1000
const MS_PER_MINUTE = 60 * MS_PER_SECOND
const MS_PER_HOUR = 60 * MS_PER_MINUTE
const MS_PER_DAY = 24 * MS_PER_HOUR
const SYNODIC_LUNAR_DAYS = 29.530588853
const SIDEREAL_DAY_SECONDS = 86164.0905
const EARTH_ORBITAL_SPEED_KM_S = 29.7847
const SPEED_OF_LIGHT_KM_S = 299792.458
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0, 0)

const PLANETS: ReadonlyArray<{
  name: string
  orbitalDays: number
  accentColor: string
}> = [
  { name: 'Mercury', orbitalDays: 87.9691, accentColor: 'text-stone-400' },
  { name: 'Venus', orbitalDays: 224.701, accentColor: 'text-amber-400' },
  { name: 'Earth', orbitalDays: 365.25636, accentColor: 'text-sky-400' },
  { name: 'Mars', orbitalDays: 686.98, accentColor: 'text-orange-500' },
  { name: 'Jupiter', orbitalDays: 4332.59, accentColor: 'text-amber-600 dark:text-amber-300' },
  { name: 'Saturn', orbitalDays: 10759.22, accentColor: 'text-yellow-500' },
  { name: 'Uranus', orbitalDays: 30688.5, accentColor: 'text-cyan-400' },
  { name: 'Neptune', orbitalDays: 60195, accentColor: 'text-blue-500' },
  { name: 'Pluto', orbitalDays: 90560, accentColor: 'text-purple-400' },
]

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

export function daysInMonth(year: number, month1To12: number): number {
  return new Date(Date.UTC(year, month1To12, 0)).getUTCDate()
}

export function resolveTimeZone(mode: TimezoneOption): string {
  if (mode === 'local') {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    } catch {
      return 'UTC'
    }
  }
  return mode
}

/**
 * Extracts calendar components in any IANA timezone using Intl.DateTimeFormat.
 */
export function getZonedParts(epochMs: number, timeZone: string): ZonedDateParts {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'long',
    hourCycle: 'h23',
  })

  const parts = dtf.formatToParts(new Date(epochMs))
  const map: Record<string, string> = {}
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value
    }
  }

  const ms = ((epochMs % 1000) + 1000) % 1000

  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
    millisecond: ms,
    weekday: map.weekday || '',
  }
}

/**
 * Converts wall-clock date/time components in a specific IANA timezone to UTC epoch ms.
 */
export function zonedTimeToEpochMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  millisecond: number,
  timeZone: string
): number {
  const targetUtc = Date.UTC(year, month - 1, day, hour, minute, second, millisecond)
  let guess = targetUtc

  for (let i = 0; i < 2; i++) {
    const p = getZonedParts(guess, timeZone)
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, p.millisecond)
    const offset = asUtc - guess
    guess = targetUtc - offset
  }

  return guess
}

export function parseBirthDate(dateStr: string): BirthDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim())
  if (!match) return { ...BIRTH_DATE }

  const year = Math.min(2100, Math.max(1900, Number.parseInt(match[1], 10)))
  const month = Math.min(12, Math.max(1, Number.parseInt(match[2], 10)))
  const maxDay = daysInMonth(year, month)
  const day = Math.min(maxDay, Math.max(1, Number.parseInt(match[3], 10)))
  return { year, month, day }
}

export function formatBirthDateInput(date: BirthDate): string {
  return `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`
}

function resolveAnniversaryInYear(year: number, month: number, day: number): { month: number; day: number } {
  if (month === 2 && day === 29 && !isLeapYear(year)) {
    return { month: 2, day: 28 }
  }
  return { month, day }
}

function getDayOfYear(year: number, month: number, day: number): number {
  let total = day
  for (let m = 1; m < month; m++) {
    total += daysInMonth(year, m)
  }
  return total
}

function getIsoWeekLabel(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const isoYear = date.getUTCFullYear()
  const yearStart = new Date(Date.UTC(isoYear, 0, 1))
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / MS_PER_DAY + 1) / 7)
  return `${isoYear}-W${String(weekNo).padStart(2, '0')}`
}

function getLeapContext(year: number, month: number, day: number): string {
  if (month === 2 && day === 29) return 'Born on Leap Day (Feb 29)'
  if (isLeapYear(year) && month === 2 && day === 28) return 'Born 1 day before Leap Day'
  if (isLeapYear(year) && month === 3 && day === 1) return 'Born 1 day after Leap Day'
  if (isLeapYear(year)) return `Born in a leap year (${year})`
  return 'Standard year (365 days)'
}

function getGenerationLabel(year: number): string {
  if (year >= 2025) return 'Gen Beta (2025+)'
  if (year >= 2013) return 'Gen Alpha (2013–2024)'
  if (year >= 1997) return 'Gen Z (1997–2012)'
  if (year >= 1981) return 'Millennial (1981–1996)'
  if (year >= 1965) return 'Gen X (1965–1980)'
  if (year >= 1946) return 'Baby Boomer (1946–1964)'
  if (year >= 1928) return 'Silent Gen (1928–1945)'
  return 'Greatest Gen (1901–1927)'
}

function getWesternZodiac(month: number, day: number): string {
  const md = month * 100 + day
  if (md >= 321 && md <= 419) return 'Aries (Mar 21 – Apr 19)'
  if (md >= 420 && md <= 520) return 'Taurus (Apr 20 – May 20)'
  if (md >= 521 && md <= 620) return 'Gemini (May 21 – Jun 20)'
  if (md >= 621 && md <= 722) return 'Cancer (Jun 21 – Jul 22)'
  if (md >= 723 && md <= 822) return 'Leo (Jul 23 – Aug 22)'
  if (md >= 823 && md <= 922) return 'Virgo (Aug 23 – Sep 22)'
  if (md >= 923 && md <= 1022) return 'Libra (Sep 23 – Oct 22)'
  if (md >= 1023 && md <= 1121) return 'Scorpio (Oct 23 – Nov 21)'
  if (md >= 1122 && md <= 1221) return 'Sagittarius (Nov 22 – Dec 21)'
  if (md >= 1222 || md <= 119) return 'Capricorn (Dec 22 – Jan 19)'
  if (md >= 120 && md <= 218) return 'Aquarius (Jan 20 – Feb 18)'
  return 'Pisces (Feb 19 – Mar 20)'
}

const CHINESE_ANIMALS = [
  ['Rat', '子'],
  ['Ox', '丑'],
  ['Tiger', '寅'],
  ['Rabbit', '卯'],
  ['Dragon', '辰'],
  ['Snake', '巳'],
  ['Horse', '午'],
  ['Goat', '未'],
  ['Monkey', '申'],
  ['Rooster', '酉'],
  ['Dog', '戌'],
  ['Pig', '亥'],
] as const

const CHINESE_STEMS = [
  ['Wood', '甲'],
  ['Wood', '乙'],
  ['Fire', '丙'],
  ['Fire', '丁'],
  ['Earth', '戊'],
  ['Earth', '己'],
  ['Metal', '庚'],
  ['Metal', '辛'],
  ['Water', '壬'],
  ['Water', '癸'],
] as const

function getChineseZodiac(year: number): string {
  const stemIdx = ((year - 1984) % 10 + 10) % 10
  const branchIdx = ((year - 1984) % 12 + 12) % 12
  const [element, stemChar] = CHINESE_STEMS[stemIdx]
  const [animal, branchChar] = CHINESE_ANIMALS[branchIdx]
  return `${element} ${animal} (${stemChar}${branchChar})`
}

const BIRTHSTONE_FLOWERS = [
  'Garnet / Carnation',
  'Amethyst / Violet',
  'Aquamarine / Daffodil',
  'Diamond / Daisy',
  'Emerald / Lily of the Valley',
  'Pearl / Rose',
  'Ruby / Larkspur',
  'Peridot / Gladiolus',
  'Sapphire / Aster',
  'Opal / Marigold',
  'Topaz / Chrysanthemum',
  'Turquoise / Narcissus',
] as const

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const

function buildBirthProfile(birthDate: BirthDate, weekday: string): BirthProfileInfo {
  const { year, month, day } = birthDate
  const dayOfYear = getDayOfYear(year, month, day)
  const daysInBirthYear = isLeapYear(year) ? 366 : 365
  const birthYearPct = (dayOfYear / daysInBirthYear) * 100
  const fullMonth = MONTH_NAMES[month - 1]
  const shortMonth = MONTH_SHORT[month - 1]

  return {
    fullDateLabel: `${weekday}, ${fullMonth} ${day}, ${year}`,
    shortDateLabel: `${shortMonth} ${day}, ${year}`,
    shortMonthDay: `${shortMonth} ${day}`,
    dayOfWeek: weekday,
    dayOfYear,
    daysInBirthYear,
    birthYearPct,
    isoWeek: getIsoWeekLabel(year, month, day),
    leapContext: getLeapContext(year, month, day),
    generation: getGenerationLabel(year),
    westernZodiac: getWesternZodiac(month, day),
    chineseZodiac: getChineseZodiac(year),
    birthstoneFlower: BIRTHSTONE_FLOWERS[month - 1],
  }
}

export function parseBirthTime(timeStr: string): { hour: number; minute: number; second: number } {
  const [h = '0', m = '0', s = '0'] = timeStr.split(':')
  const hour = Math.min(23, Math.max(0, Number.parseInt(h, 10) || 0))
  const minute = Math.min(59, Math.max(0, Number.parseInt(m, 10) || 0))
  const second = Math.min(59, Math.max(0, Number.parseInt(s, 10) || 0))
  return { hour, minute, second }
}

/**
 * Computes exact calendar-accurate years, months, days, hours, minutes, seconds, ms.
 */
export function computeExactCalendarAge(
  birth: ZonedDateParts,
  now: ZonedDateParts
): ExactCalendarAge {
  let ms = now.millisecond - birth.millisecond
  let sec = now.second - birth.second
  let min = now.minute - birth.minute
  let hr = now.hour - birth.hour
  let day = now.day - birth.day
  let mon = now.month - birth.month
  let yr = now.year - birth.year

  if (ms < 0) {
    ms += 1000
    sec -= 1
  }
  if (sec < 0) {
    sec += 60
    min -= 1
  }
  if (min < 0) {
    min += 60
    hr -= 1
  }
  if (hr < 0) {
    hr += 24
    day -= 1
  }
  if (day < 0) {
    const prevMonth = now.month === 1 ? 12 : now.month - 1
    const prevMonthYear = now.month === 1 ? now.year - 1 : now.year
    day += daysInMonth(prevMonthYear, prevMonth)
    mon -= 1
  }
  if (mon < 0) {
    mon += 12
    yr -= 1
  }

  return {
    years: Math.max(0, yr),
    months: Math.max(0, mon),
    days: Math.max(0, day),
    hours: Math.max(0, hr),
    minutes: Math.max(0, min),
    seconds: Math.max(0, sec),
    milliseconds: Math.max(0, ms),
  }
}

function getMoonPhaseName(fraction: number): string {
  if (fraction < 0.03 || fraction >= 0.97) return 'New Moon'
  if (fraction < 0.22) return 'Waxing Crescent'
  if (fraction < 0.28) return 'First Quarter'
  if (fraction < 0.47) return 'Waxing Gibbous'
  if (fraction < 0.53) return 'Full Moon'
  if (fraction < 0.72) return 'Waning Gibbous'
  if (fraction < 0.78) return 'Last Quarter'
  return 'Waning Crescent'
}

function buildMilestones(
  birthDate: BirthDate,
  birthMs: number,
  nowMs: number,
  timeZone: string,
  birthTime: { hour: number; minute: number; second: number }
): MilestoneItem[] {
  const definitions: Array<{
    id: string
    label: string
    category: MilestoneItem['category']
    targetDateMs: number
  }> = []

  const dayTargets = [1000, 2500, 5000, 7500, 8000, 8500, 9000, 10000, 15000, 20000, 25000, 30000]
  for (const d of dayTargets) {
    definitions.push({
      id: `d-${d}`,
      label: `${d.toLocaleString('en-US')} Days`,
      category: 'days',
      targetDateMs: birthMs + d * MS_PER_DAY,
    })
  }

  const secTargets = [
    { val: 100_000_000, label: '100M Seconds' },
    { val: 500_000_000, label: '500M Seconds' },
    { val: 750_000_000, label: '750M Seconds' },
    { val: 1_000_000_000, label: '1 Gigasecond (1B s)' },
    { val: 1_500_000_000, label: '1.5B Seconds' },
    { val: 2_000_000_000, label: '2B Seconds' },
  ]
  for (const s of secTargets) {
    definitions.push({
      id: `s-${s.val}`,
      label: s.label,
      category: 'seconds',
      targetDateMs: birthMs + s.val * MS_PER_SECOND,
    })
  }

  const hourTargets = [50_000, 100_000, 150_000, 200_000, 250_000, 300_000, 500_000]
  for (const h of hourTargets) {
    definitions.push({
      id: `h-${h}`,
      label: `${h.toLocaleString('en-US')} Hours`,
      category: 'hours',
      targetDateMs: birthMs + h * MS_PER_HOUR,
    })
  }

  const minTargets = [5_000_000, 10_000_000, 12_000_000, 15_000_000, 20_000_000]
  for (const m of minTargets) {
    definitions.push({
      id: `m-${m}`,
      label: `${(m / 1_000_000).toLocaleString('en-US')}M Minutes`,
      category: 'minutes',
      targetDateMs: birthMs + m * MS_PER_MINUTE,
    })
  }

  const weekTargets = [500, 1000, 1200, 1500, 2000, 3000]
  for (const w of weekTargets) {
    definitions.push({
      id: `w-${w}`,
      label: `${w.toLocaleString('en-US')} Weeks`,
      category: 'weeks',
      targetDateMs: birthMs + w * 7 * MS_PER_DAY,
    })
  }

  const yearTargets = [18, 20, 21, 25, 30, 40, 50, 60, 75, 80]
  for (const y of yearTargets) {
    const targetYear = birthDate.year + y
    const anniv = resolveAnniversaryInYear(targetYear, birthDate.month, birthDate.day)
    definitions.push({
      id: `y-${y}`,
      label: y === 25 ? 'Quarter Century (25y)' : `${y}th Birthday`,
      category: 'years',
      targetDateMs: zonedTimeToEpochMs(
        targetYear,
        anniv.month,
        anniv.day,
        birthTime.hour,
        birthTime.minute,
        birthTime.second,
        0,
        timeZone
      ),
    })
  }

  return definitions
    .map((def) => ({
      ...def,
      achieved: nowMs >= def.targetDateMs,
      deltaMs: Math.abs(nowMs - def.targetDateMs),
    }))
    .sort((a, b) => a.targetDateMs - b.targetDateMs)
}

export function computeAgeTelemetry(
  nowMs: number,
  birthTimeStr: string,
  timezoneMode: TimezoneOption,
  birthDateInput: BirthDate = BIRTH_DATE
): AgeTelemetry {
  const resolvedTimeZone = resolveTimeZone(timezoneMode)
  const birthTime = parseBirthTime(birthTimeStr)
  const clampedDay = Math.min(daysInMonth(birthDateInput.year, birthDateInput.month), Math.max(1, birthDateInput.day))
  const birthDate: BirthDate = {
    year: birthDateInput.year,
    month: birthDateInput.month,
    day: clampedDay,
  }

  const birthMs = zonedTimeToEpochMs(
    birthDate.year,
    birthDate.month,
    birthDate.day,
    birthTime.hour,
    birthTime.minute,
    birthTime.second,
    0,
    resolvedTimeZone
  )

  const birthParts = getZonedParts(birthMs, resolvedTimeZone)
  const nowParts = getZonedParts(nowMs, resolvedTimeZone)
  const isFutureBirth = nowMs < birthMs
  const exact = isFutureBirth
    ? { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, milliseconds: 0 }
    : computeExactCalendarAge(birthParts, nowParts)

  const lastBirthdayYear = birthDate.year + exact.years
  const nextBirthdayYear = lastBirthdayYear + 1
  const lastAnniv = resolveAnniversaryInYear(lastBirthdayYear, birthDate.month, birthDate.day)
  const nextAnniv = resolveAnniversaryInYear(nextBirthdayYear, birthDate.month, birthDate.day)

  const lastBirthdayMs = zonedTimeToEpochMs(
    lastBirthdayYear,
    lastAnniv.month,
    lastAnniv.day,
    birthTime.hour,
    birthTime.minute,
    birthTime.second,
    0,
    resolvedTimeZone
  )

  const nextBirthdayMs = isFutureBirth
    ? birthMs
    : zonedTimeToEpochMs(
        nextBirthdayYear,
        nextAnniv.month,
        nextAnniv.day,
        birthTime.hour,
        birthTime.minute,
        birthTime.second,
        0,
        resolvedTimeZone
      )

  const yearSpanMs = Math.max(1, nextBirthdayMs - lastBirthdayMs)
  const yearElapsedMs = isFutureBirth ? 0 : Math.max(0, nowMs - lastBirthdayMs)
  const yearFraction = isFutureBirth ? 0 : Math.min(1, Math.max(0, yearElapsedMs / yearSpanMs))
  const decimalAge = exact.years + yearFraction
  const yearProgressPct = yearFraction * 100

  const nextBirthdayParts = getZonedParts(nextBirthdayMs, resolvedTimeZone)

  const remainingToBirthdayMs = Math.max(0, nextBirthdayMs - nowMs)
  const remDays = Math.floor(remainingToBirthdayMs / MS_PER_DAY)
  const remHours = Math.floor((remainingToBirthdayMs % MS_PER_DAY) / MS_PER_HOUR)
  const remMinutes = Math.floor((remainingToBirthdayMs % MS_PER_HOUR) / MS_PER_MINUTE)
  const remSeconds = Math.floor((remainingToBirthdayMs % MS_PER_MINUTE) / MS_PER_SECOND)

  // Half-birthday (+6 months from birth month/day, clamped for short months)
  const halfMonthRaw = birthDate.month + 6
  const halfMonth = halfMonthRaw > 12 ? halfMonthRaw - 12 : halfMonthRaw
  const halfYearOffset = halfMonthRaw > 12 ? 1 : 0
  const halfYearThisCycle = lastBirthdayYear + halfYearOffset
  const halfDayThisCycle = Math.min(daysInMonth(halfYearThisCycle, halfMonth), birthDate.day)
  const halfBirthdayCurrentCycleMs = zonedTimeToEpochMs(
    halfYearThisCycle,
    halfMonth,
    halfDayThisCycle,
    birthTime.hour,
    birthTime.minute,
    birthTime.second,
    0,
    resolvedTimeZone
  )
  const isPastHalfThisCycle = !isFutureBirth && nowMs >= halfBirthdayCurrentCycleMs
  const nextHalfYear = isPastHalfThisCycle ? halfYearThisCycle + 1 : halfYearThisCycle
  const nextHalfDay = Math.min(daysInMonth(nextHalfYear, halfMonth), birthDate.day)
  const nextHalfBirthdayMs = isPastHalfThisCycle
    ? zonedTimeToEpochMs(
        nextHalfYear,
        halfMonth,
        nextHalfDay,
        birthTime.hour,
        birthTime.minute,
        birthTime.second,
        0,
        resolvedTimeZone
      )
    : halfBirthdayCurrentCycleMs

  const elapsedMs = Math.max(0, nowMs - birthMs)
  const totalSeconds = elapsedMs / MS_PER_SECOND
  const totalMinutes = elapsedMs / MS_PER_MINUTE
  const totalHours = elapsedMs / MS_PER_HOUR
  const totalDays = elapsedMs / MS_PER_DAY
  const totalWeeks = totalDays / 7
  const exactMonths = exact.years * 12 + exact.months
  const approxMonths = totalDays / 30.436875

  // Leap days (Feb 29) experienced between birthMs and nowMs
  const leapYearsLived: number[] = []
  if (!isFutureBirth) {
    for (let y = birthDate.year; y <= nowParts.year; y++) {
      if (isLeapYear(y)) {
        const feb29Ms = zonedTimeToEpochMs(y, 2, 29, 0, 0, 0, 0, resolvedTimeZone)
        if (feb29Ms > birthMs && feb29Ms <= nowMs) {
          leapYearsLived.push(y)
        }
      }
    }
  }

  // Planetary ages
  const planetary: PlanetaryAge[] = PLANETS.map((p) => {
    const age = totalDays / p.orbitalDays
    const nextIntAge = Math.floor(age) + 1
    const daysUntilNextBirthday = (nextIntAge - age) * p.orbitalDays
    const nextBirthdayDate = new Date(nowMs + daysUntilNextBirthday * MS_PER_DAY)
    return {
      name: p.name,
      orbitalDays: p.orbitalDays,
      age,
      daysUntilNextBirthday,
      nextBirthdayDate,
      accentColor: p.accentColor,
    }
  })

  // Lunar cycles
  const cyclesLived = totalDays / SYNODIC_LUNAR_DAYS
  const daysSinceRefNewMoon = (nowMs - KNOWN_NEW_MOON_MS) / MS_PER_DAY
  const phaseFraction = ((daysSinceRefNewMoon % SYNODIC_LUNAR_DAYS) + SYNODIC_LUNAR_DAYS) % SYNODIC_LUNAR_DAYS / SYNODIC_LUNAR_DAYS
  const fullMoonFraction = 0.5
  const diffToFull = phaseFraction <= fullMoonFraction
    ? fullMoonFraction - phaseFraction
    : 1 - phaseFraction + fullMoonFraction
  const daysUntilFullMoon = diffToFull * SYNODIC_LUNAR_DAYS

  // Cosmic motion
  const sunOrbitKm = totalSeconds * EARTH_ORBITAL_SPEED_KM_S
  const earthRotations = totalSeconds / SIDEREAL_DAY_SECONDS
  const lightKmFromBirthSignal = totalSeconds * SPEED_OF_LIGHT_KM_S
  const lightYearsTraveledFromBirthSignal = totalDays / 365.25

  // Physiological estimates (statistical averages)
  const heartbeats = totalMinutes * 72
  const breaths = totalMinutes * 16
  const blinks = totalMinutes * (16 / 24) * 15
  const sleepHours = totalHours * (8 / 24)
  const sleepYears = sleepHours / (24 * 365.2425)

  // Birthday table (Age 0 through at least Age 35, expanded if older)
  const tableMaxAge = Math.max(35, exact.years + 5)
  const birthdayTable: BirthdayRow[] = []
  for (let age = 0; age <= tableMaxAge; age++) {
    const yr = birthDate.year + age
    const anniv = resolveAnniversaryInYear(yr, birthDate.month, birthDate.day)
    const bMs = zonedTimeToEpochMs(
      yr,
      anniv.month,
      anniv.day,
      birthTime.hour,
      birthTime.minute,
      birthTime.second,
      0,
      resolvedTimeZone
    )
    const bParts = getZonedParts(bMs, resolvedTimeZone)
    let status: BirthdayRow['status'] = 'upcoming'
    if (!isFutureBirth) {
      if (age < exact.years) status = 'past'
      else if (age === exact.years) status = 'current'
    }

    birthdayTable.push({
      age,
      year: yr,
      weekday: bParts.weekday,
      isLeapYear: isLeapYear(yr),
      status,
    })
  }

  const isoDuration = `P${exact.years}Y${exact.months}M${exact.days}DT${exact.hours}H${exact.minutes}M${exact.seconds}S`
  const julianDayAtBirth = birthMs / MS_PER_DAY + 2440587.5
  const profile = buildBirthProfile(birthDate, birthParts.weekday)

  return {
    nowMs,
    birthMs,
    birthDate,
    isFutureBirth,
    resolvedTimeZone,
    birthParts,
    nowParts,
    profile,
    exact,
    decimalAge,
    yearProgressPct,
    lastBirthdayMs,
    nextBirthdayMs,
    nextBirthdayWeekday: nextBirthdayParts.weekday,
    nextBirthdayAge: exact.years + 1,
    untilNextBirthday: {
      days: remDays,
      hours: remHours,
      minutes: remMinutes,
      seconds: remSeconds,
    },
    sinceLastBirthdayDays: yearElapsedMs / MS_PER_DAY,
    halfBirthday: {
      nextDateMs: nextHalfBirthdayMs,
      daysUntil: Math.max(0, (nextHalfBirthdayMs - nowMs) / MS_PER_DAY),
      isPastThisCycle: isPastHalfThisCycle,
    },
    totals: {
      milliseconds: elapsedMs,
      seconds: totalSeconds,
      minutes: totalMinutes,
      hours: totalHours,
      days: totalDays,
      weeks: totalWeeks,
      exactMonths,
      approxMonths,
      siderealDays: earthRotations,
    },
    leapYearsLived,
    planetary,
    lunar: {
      cyclesLived,
      phaseFraction,
      phaseName: getMoonPhaseName(phaseFraction),
      daysUntilFullMoon,
    },
    cosmic: {
      sunOrbitKm,
      earthRotations,
      lightYearsTraveledFromBirthSignal,
      lightKmFromBirthSignal,
    },
    physiology: {
      heartbeats,
      breaths,
      blinks,
      sleepHours,
      sleepYears,
    },
    milestones: buildMilestones(birthDate, birthMs, nowMs, resolvedTimeZone, birthTime),
    birthdayTable,
    isoDuration,
    julianDayAtBirth,
  }
}

export function formatDurationHuman(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  const seconds = totalSec % 60

  if (days >= 365) {
    const yrs = Math.floor(days / 365.2425)
    const remDays = Math.round(days - yrs * 365.2425)
    return `${yrs}y ${remDays}d`
  }
  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`
  }
  return `${hours}h ${minutes}m ${seconds}s`
}
