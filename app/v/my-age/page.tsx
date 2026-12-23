
'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BedDouble,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Eye,
  Heart,
  Lock,
  Orbit,
  RotateCcw,
  Sparkles,
  Terminal,
  Timer,
  Trophy,
  Wind,
} from 'lucide-react'

import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { cn } from '@/lib/utils'

import {
  DEFAULT_BIRTH_DATE_STR,
  DEFAULT_BIRTH_TIME_STR,
  computeAgeTelemetry,
  formatDurationHuman,
  parseBirthDate,
  type AgeTelemetry,
  type MilestoneItem,
  type TimezoneOption,
} from '@/lib/age-chrono'

const STORAGE_BIRTH_DATE_KEY = 'chrono_birth_date_v1'
const STORAGE_BIRTH_TIME_KEY = 'chrono_birth_time_v1'
const STORAGE_TZ_KEY = 'chrono_tz_v1'

type MilestoneFilter = 'all' | 'upcoming' | 'achieved'

function pad2(n: number) {
  return String(Math.floor(n)).padStart(2, '0')
}

function pad3(n: number) {
  return String(Math.floor(n)).padStart(3, '0')
}

function formatDateTime(ms: number, timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString()
  }
}

function formatDateOnly(ms: number, timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toDateString()
  }
}

/**
 * Isolated live clock.
 * Only this component updates approximately 20 times per second.
 */
function LiveClock({ timeZone }: { timeZone: string }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let rafId = 0
    let lastUpdate = 0

    const tick = (timestamp: number) => {
      if (timestamp - lastUpdate >= 47) {
        setNow(Date.now())
        lastUpdate = timestamp
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => window.cancelAnimationFrame(rafId)
  }, [])

  const formatted = formatDateTime(now, timeZone)
  const date = new Date(now)

  return (
    <span className="tabular-nums">
      {formatted}:{pad2(date.getSeconds())}.
      {pad3(date.getMilliseconds())}
    </span>
  )
}

function SectionHeading({
  eyebrow,
  title,
  description,
  icon,
  right,
}: {
  eyebrow: string
  title: string
  description?: string
  icon: React.ReactNode
  right?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-5">
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="text-accent">{icon}</span>
          <span>{eyebrow}</span>
        </div>

        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h2>

        {description && (
          <p className="text-sm text-muted-foreground max-w-xl">
            {description}
          </p>
        )}
      </div>

      {right}
    </div>
  )
}

function MetricCard({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string
  value: string
  sub?: string
  highlight?: boolean
}) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-xl border p-4 sm:p-5 transition-colors',
        highlight
          ? 'border-accent/30 bg-accent/[0.04]'
          : 'border-border/70 bg-card hover:border-border'
      )}
    >
      <p className="text-xs text-muted-foreground font-medium">
        {label}
      </p>

      <p className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-foreground tabular-nums break-words">
        {value}
      </p>

      {sub && (
        <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
          {sub}
        </p>
      )}
    </div>
  )
}

function DetailRow({
  label,
  value,
}: {
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 py-3 border-b border-border/60 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground text-right break-all">
        {value}
      </span>
    </div>
  )
}

export default function PrivateAgeTelemetryPage() {
  const [mounted, setMounted] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [birthDateStr, setBirthDateStr] = useState(DEFAULT_BIRTH_DATE_STR)
  const [birthTime, setBirthTime] = useState(DEFAULT_BIRTH_TIME_STR)
  const [tzMode, setTzMode] =
    useState<TimezoneOption>('Africa/Nairobi')
  const [milestoneFilter, setMilestoneFilter] =
    useState<MilestoneFilter>('all')
  const [copied, setCopied] = useState(false)

  // Restore preferences
  useEffect(() => {
    try {
      const savedDate = window.localStorage.getItem(
        STORAGE_BIRTH_DATE_KEY
      )

      const savedTime = window.localStorage.getItem(
        STORAGE_BIRTH_TIME_KEY
      )

      const savedTz = window.localStorage.getItem(
        STORAGE_TZ_KEY
      ) as TimezoneOption | null

      if (savedDate && /^\d{4}-\d{2}-\d{2}$/.test(savedDate)) {
        setBirthDateStr(savedDate)
      }

      if (savedTime && /^\d{2}:\d{2}(:\d{2})?$/.test(savedTime)) {
        setBirthTime(
          savedTime.length === 5
            ? `${savedTime}:00`
            : savedTime
        )
      }

      if (
        savedTz === 'Africa/Nairobi' ||
        savedTz === 'local' ||
        savedTz === 'UTC'
      ) {
        setTzMode(savedTz)
      }
    } catch {
      // Local storage may be unavailable.
    }

    setNowMs(Date.now())
    setMounted(true)
  }, [])

  // Update calculations once per second.
  useEffect(() => {
    if (!mounted) return

    const interval = window.setInterval(() => {
      setNowMs(Date.now())
    }, 1000)

    return () => window.clearInterval(interval)
  }, [mounted])

  const handleBirthDateChange = (value: string) => {
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? value
      : DEFAULT_BIRTH_DATE_STR

    setBirthDateStr(normalized)

    try {
      window.localStorage.setItem(
        STORAGE_BIRTH_DATE_KEY,
        normalized
      )
    } catch {
      // Ignore storage errors.
    }
  }

  const handleBirthTimeChange = (value: string) => {
    const normalized = value.length === 5
      ? `${value}:00`
      : value || DEFAULT_BIRTH_TIME_STR

    setBirthTime(normalized)

    try {
      window.localStorage.setItem(
        STORAGE_BIRTH_TIME_KEY,
        normalized
      )
    } catch {
      // Ignore storage errors.
    }
  }

  const handleTzChange = (mode: TimezoneOption) => {
    setTzMode(mode)

    try {
      window.localStorage.setItem(STORAGE_TZ_KEY, mode)
    } catch {
      // Ignore storage errors.
    }
  }

  const isCustomConfig =
    birthDateStr !== DEFAULT_BIRTH_DATE_STR ||
    birthTime !== DEFAULT_BIRTH_TIME_STR ||
    tzMode !== 'Africa/Nairobi'

  const resetSettings = () => {
    handleBirthDateChange(DEFAULT_BIRTH_DATE_STR)
    handleBirthTimeChange(DEFAULT_BIRTH_TIME_STR)
    handleTzChange('Africa/Nairobi')
  }

  const parsedBirthDate = useMemo(
    () => parseBirthDate(birthDateStr),
    [birthDateStr]
  )

  const telemetry: AgeTelemetry | null = useMemo(() => {
    if (!mounted) return null

    return computeAgeTelemetry(nowMs, birthTime, tzMode, parsedBirthDate)
  }, [mounted, nowMs, birthTime, tzMode, parsedBirthDate])

  const copySummary = async () => {
    if (!telemetry) return

    const summary = [
      `My DOB: ${telemetry.birthDate.year}-${pad2(telemetry.birthDate.month)}-${pad2(telemetry.birthDate.day)} ${birthTime} (${telemetry.resolvedTimeZone})`,
      `My Exact Age: ${telemetry.exact.years}y ${telemetry.exact.months}m ${telemetry.exact.days}d ${pad2(telemetry.exact.hours)}:${pad2(telemetry.exact.minutes)}:${pad2(telemetry.exact.seconds)}`,
      `My Decimal Age: ${telemetry.decimalAge.toFixed(9)} yrs`,
      `My Total Days: ${telemetry.totals.days.toFixed(4)}`,
      `My Total Seconds: ${Math.floor(telemetry.totals.seconds).toLocaleString('en-US')}`,
      `My ISO-8601: ${telemetry.isoDuration}`,
    ].join('\n')

    try {
      await navigator.clipboard.writeText(summary)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard permission may be unavailable.
    }
  }

  if (!mounted || !telemetry) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1 flex items-center justify-center p-6 pt-24">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Clock className="h-4 w-4 animate-spin text-accent" />
            <span>Loading my time data...</span>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const {
    exact,
    totals,
    planetary,
    lunar,
    cosmic,
    physiology,
    milestones,
    profile,
    birthDate,
  } = telemetry

  const [birthstone, birthFlower] = profile.birthstoneFlower.split(' / ')

  const upcomingMilestones = milestones.filter(
    (m) => !m.achieved
  )

  const achievedMilestones = milestones.filter(
    (m) => m.achieved
  )

  const nextThreeMilestones = upcomingMilestones.slice(0, 3)

  const recentThreeMilestones = achievedMilestones
    .slice(-3)
    .reverse()

  const filteredMilestones: MilestoneItem[] =
    milestoneFilter === 'upcoming'
      ? upcomingMilestones
      : milestoneFilter === 'achieved'
        ? [...achievedMilestones].reverse()
        : milestones

  const totalSecInt = Math.floor(totals.seconds)
  const remainderDaysInWeek = Math.floor(totals.days % 7)

  const lifeGridTotalYears = Math.max(90, exact.years + 1)

  const livedPctOf90 = Math.min(
    100,
    (telemetry.decimalAge / lifeGridTotalYears) * 100
  )

  const maxDateStr = `${telemetry.nowParts.year}-${pad2(telemetry.nowParts.month)}-${pad2(telemetry.nowParts.day)}`
  const fullMonthName = profile.fullDateLabel.split(', ')[1]?.replace(/\s+\d+$/, '') || ''

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-8 w-full">

        {/* CONTROLS BAR */}
        <section className="rounded-2xl border border-border/70 bg-card/85 backdrop-blur-md px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">

          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-accent/10 flex items-center justify-center text-accent shrink-0">
              <Clock className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight flex items-center gap-2">
                <span>My Personal Timeline</span>
                {isCustomConfig && (
                  <span className="rounded-full bg-secondary border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Custom DOB
                  </span>
                )}
              </p>
              <p className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="h-3 w-3" />
                <span>Private • Calculated locally in the browser</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">

            <label className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/80 px-2.5 py-2 text-xs">
              <span className="text-muted-foreground">DOB</span>

              <input
                type="date"
                min="1900-01-01"
                max={maxDateStr}
                value={birthDateStr}
                onChange={(e) =>
                  handleBirthDateChange(e.target.value)
                }
                aria-label="Birth date"
                className="bg-transparent text-foreground font-medium tabular-nums focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/80 px-2.5 py-2 text-xs">
              <span className="hidden sm:inline text-muted-foreground">
                Time
              </span>

              <input
                type="time"
                step="1"
                value={birthTime}
                onChange={(e) =>
                  handleBirthTimeChange(e.target.value)
                }
                aria-label="Birth time"
                className="w-[88px] bg-transparent text-foreground font-medium tabular-nums focus:outline-none"
              />
            </label>

            <select
              value={tzMode}
              onChange={(e) =>
                handleTzChange(e.target.value as TimezoneOption)
              }
              aria-label="Timezone reference"
              className="max-w-[110px] sm:max-w-none rounded-lg border border-border/70 bg-background/80 px-2.5 py-2 text-xs text-foreground focus:outline-none cursor-pointer"
            >
              <option value="Africa/Nairobi">EAT</option>
              <option value="local">Local time</option>
              <option value="UTC">UTC</option>
            </select>

            {isCustomConfig && (
              <button
                onClick={resetSettings}
                title="Reset to my default (Feb 28, 2004 • 00:00:00 EAT)"
                aria-label="Reset to my default birthday and time"
                className="h-9 px-2.5 flex items-center justify-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 text-accent text-xs font-medium hover:bg-accent/20 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}

            <button
              onClick={copySummary}
              aria-label="Copy my age summary"
              className="h-9 w-9 sm:w-auto sm:px-3 flex items-center justify-center gap-2 rounded-lg border border-border/70 bg-background/80 text-xs sm:text-sm hover:bg-secondary transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-500" />
                  <span className="hidden sm:inline">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span className="hidden sm:inline">Copy summary</span>
                </>
              )}
            </button>
          </div>
        </section>

        {telemetry.isFutureBirth && (
          <div className="mt-6 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
            That birth date is in the future — pick a past date/time or click Reset to return to my default origin.
          </div>
        )}

        {/* HERO */}
        <section className="pt-10 sm:pt-14 pb-14 sm:pb-20">

          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <div>
              <p className="text-sm text-muted-foreground">
                Born {profile.fullDateLabel}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Currently viewing time in {telemetry.resolvedTimeZone}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Updating live
            </div>
          </div>

          <div className="max-w-3xl">
            <p className="text-sm font-medium text-accent mb-4">
              My time so far
            </p>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-tight">
              My life,
              <br />
              <span className="text-muted-foreground">
                in numbers.
              </span>
            </h1>

            <p className="mt-5 text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
              Every second adds to my story. Here&apos;s a live
              breakdown of the time I&apos;ve spent on Earth.
            </p>
          </div>

          {/* AGE DISPLAY */}
          <div className="mt-12 sm:mt-16">

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-y-8 gap-x-4 sm:gap-6">

              {[
                {
                  label: 'Years',
                  value: String(exact.years),
                  highlight: true,
                },
                {
                  label: 'Months',
                  value: pad2(exact.months),
                },
                {
                  label: 'Days',
                  value: pad2(exact.days),
                },
                {
                  label: 'Hours',
                  value: pad2(exact.hours),
                },
                {
                  label: 'Minutes',
                  value: pad2(exact.minutes),
                },
                {
                  label: 'Seconds',
                  value: `${pad2(exact.seconds)}.${pad3(exact.milliseconds)}`,
                },
              ].map((unit) => (
                <div key={unit.label} className="min-w-0">
                  <div
                    className={cn(
                      'font-mono font-semibold tracking-tight tabular-nums break-all',
                      unit.label === 'Seconds'
                        ? 'text-2xl sm:text-3xl'
                        : 'text-3xl sm:text-4xl md:text-5xl',
                      unit.highlight
                        ? 'text-accent'
                        : 'text-foreground'
                    )}
                  >
                    {unit.value}
                  </div>

                  <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
                    {unit.label}
                  </p>
                </div>
              ))}

            </div>
          </div>

          {/* DECIMAL AGE */}
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border/70 pt-6">

            <div>
              <p className="text-xs text-muted-foreground">
                Decimal age
              </p>
              <p className="mt-1 text-xl font-mono font-semibold tabular-nums">
                {telemetry.decimalAge.toFixed(9)}
                <span className="text-sm text-muted-foreground ml-2">
                  years
                </span>
              </p>
            </div>

            <div className="hidden sm:block h-9 w-px bg-border" />

            <div>
              <p className="text-xs text-muted-foreground">
                Live clock
              </p>
              <p className="mt-1 text-sm font-mono font-medium tabular-nums">
                <LiveClock timeZone={telemetry.resolvedTimeZone} />
              </p>
            </div>

          </div>

          {/* BIRTHDAY PROGRESS */}
          <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-10">

            <div>
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <p className="text-sm font-medium">
                    Progress towards my next birthday
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Age {exact.years} to {telemetry.nextBirthdayAge}
                  </p>
                </div>

                <span className="text-sm font-semibold text-accent tabular-nums">
                  {telemetry.yearProgressPct.toFixed(2)}%
                </span>
              </div>

              <div className="h-2 rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, telemetry.yearProgressPct)
                    )}%`,
                  }}
                />
              </div>

              <div className="flex justify-between gap-3 mt-3 text-xs text-muted-foreground">
                <span>
                  {telemetry.sinceLastBirthdayDays.toFixed(1)} days since my last birthday
                </span>
                <span>
                  {(100 - telemetry.yearProgressPct).toFixed(2)}% left
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">

              <div>
                <p className="text-xs text-muted-foreground">
                  My next birthday · Age {telemetry.nextBirthdayAge}
                </p>

                <p className="mt-2 text-lg font-semibold tabular-nums">
                  {telemetry.untilNextBirthday.days}d{' '}
                  {pad2(telemetry.untilNextBirthday.hours)}h{' '}
                  {pad2(telemetry.untilNextBirthday.minutes)}m
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  {telemetry.nextBirthdayWeekday}, {fullMonthName} {birthDate.day}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  My next half-birthday
                </p>

                <p className="mt-2 text-lg font-semibold tabular-nums">
                  {telemetry.halfBirthday.daysUntil.toFixed(1)} days
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDateOnly(
                    telemetry.halfBirthday.nextDateMs,
                    telemetry.resolvedTimeZone
                  )}
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* LIFETIME STATISTICS */}
        <section className="py-12 space-y-7 border-t border-border/70">

          <SectionHeading
            eyebrow="01 · Lifetime statistics"
            title="Time lived"
            description="A different way to measure the time that has passed."
            icon={<Timer className="h-4 w-4" />}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">

            <MetricCard
              label="Total seconds"
              value={totalSecInt.toLocaleString('en-US')}
              sub={`${((totalSecInt / 1_000_000_000) * 100).toFixed(3)}% of one billion seconds`}
              highlight
            />

            <MetricCard
              label="Total milliseconds"
              value={Math.floor(totals.milliseconds).toLocaleString('en-US')}
              sub="1,000 milliseconds per second"
            />

            <MetricCard
              label="Total minutes"
              value={Math.floor(totals.minutes).toLocaleString('en-US')}
              sub={`${totals.minutes.toFixed(2)} minutes in total`}
            />

            <MetricCard
              label="Total hours"
              value={Math.floor(totals.hours).toLocaleString('en-US')}
              sub={`${totals.hours.toFixed(3)} hours in total`}
            />

            <MetricCard
              label="Total days"
              value={totals.days.toLocaleString('en-US', {
                minimumFractionDigits: 4,
                maximumFractionDigits: 4,
              })}
              sub={`${totals.siderealDays.toFixed(2)} sidereal rotations`}
            />

            <MetricCard
              label="Total weeks"
              value={`${Math.floor(totals.weeks).toLocaleString('en-US')} weeks`}
              sub={`Plus ${remainderDaysInWeek} days`}
            />

            <MetricCard
              label="Calendar months"
              value={`${totals.exactMonths} months + ${exact.days} days`}
              sub={`${totals.approxMonths.toFixed(3)} average solar months`}
            />

            <MetricCard
              label="Leap days experienced"
              value={String(telemetry.leapYearsLived.length)}
              sub={telemetry.leapYearsLived.join(', ') || 'None yet'}
            />

            <MetricCard
              label="Decades lived"
              value={`${(telemetry.decimalAge / 10).toFixed(6)}`}
              sub={`${telemetry.decimalAge.toFixed(2)}% of a century`}
            />

          </div>
        </section>

        {/* MILESTONES */}
        <section className="py-12 space-y-7 border-t border-border/70">

          <SectionHeading
            eyebrow="02 · Life milestones"
            title="Key moments in time"
            description="A record of important time-based milestones, both reached and still ahead."
            icon={<Trophy className="h-4 w-4" />}
            right={
              <div className="flex items-center gap-1 rounded-lg border border-border/70 p-1">
                {(['all', 'upcoming', 'achieved'] as const).map(
                  (tab) => (
                    <button
                      key={tab}
                      onClick={() => setMilestoneFilter(tab)}
                      className={cn(
                        'px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors',
                        milestoneFilter === tab
                          ? 'bg-secondary text-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {tab}
                    </button>
                  )
                )}
              </div>
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

            {/* UPCOMING */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                  Coming up
                </h3>
                <span className="text-xs text-muted-foreground">
                  Next milestones
                </span>
              </div>

              {nextThreeMilestones.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No upcoming milestones.
                </p>
              ) : (
                <div className="space-y-0">
                  {nextThreeMilestones.map((m) => (
                    <div
                      key={m.id}
                      className="py-4 border-b border-border/70 last:border-0 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {m.label}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDateOnly(
                            m.targetDateMs,
                            telemetry.resolvedTimeZone
                          )}
                        </p>
                      </div>

                      <span className="text-xs text-accent font-medium text-right shrink-0">
                        In {formatDurationHuman(m.deltaMs)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ACHIEVED */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                  Already reached
                </h3>
                <span className="text-xs text-muted-foreground">
                  Recent milestones
                </span>
              </div>

              {recentThreeMilestones.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No milestones reached yet.
                </p>
              ) : (
                <div className="space-y-0">
                  {recentThreeMilestones.map((m) => (
                    <div
                      key={m.id}
                      className="py-4 border-b border-border/70 last:border-0 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />

                        <div className="min-w-0">
                          <p className="text-sm font-medium">
                            {m.label}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDateOnly(
                              m.targetDateMs,
                              telemetry.resolvedTimeZone
                            )}
                          </p>
                        </div>
                      </div>

                      <span className="text-xs text-muted-foreground text-right shrink-0">
                        {formatDurationHuman(m.deltaMs)} ago
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* FULL LIST */}
          <div className="rounded-xl border border-border/70 overflow-hidden">

            <div className="px-4 py-3 bg-secondary/30 border-b border-border/70 flex items-center justify-between">
              <p className="text-sm font-medium">
                All milestones
              </p>
              <span className="text-xs text-muted-foreground">
                {filteredMilestones.length} entries
              </span>
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-border/70">
              {filteredMilestones.map((m) => (
                <div
                  key={m.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-secondary/20 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full shrink-0',
                        m.achieved
                          ? 'bg-emerald-500'
                          : 'bg-accent'
                      )}
                    />

                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {m.label}
                      </p>

                      <p className="text-xs text-muted-foreground mt-0.5">
                        {m.category}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="text-muted-foreground">
                      {formatDateTime(
                        m.targetDateMs,
                        telemetry.resolvedTimeZone
                      )}
                    </span>

                    <span
                      className={cn(
                        'font-medium min-w-[100px] text-right',
                        m.achieved
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-accent'
                      )}
                    >
                      {m.achieved
                        ? `${formatDurationHuman(m.deltaMs)} ago`
                        : `In ${formatDurationHuman(m.deltaMs)}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* BEYOND EARTH */}
        <section className="py-12 space-y-7 border-t border-border/70">

          <SectionHeading
            eyebrow="03 · Astronomy"
            title="Beyond Earth"
            description="My time on Earth also represents time spent moving through the solar system."
            icon={<Orbit className="h-4 w-4" />}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">

            <MetricCard
              label="Solar orbit travelled"
              value={`${(cosmic.sunOrbitKm / 1_000_000_000).toFixed(4)}B km`}
              sub={`${Math.round(cosmic.sunOrbitKm).toLocaleString('en-US')} km around the galaxy`}
            />

            <MetricCard
              label="Lunar cycles"
              value={lunar.cyclesLived.toFixed(4)}
              sub={`Current phase: ${lunar.phaseName}`}
            />

            <MetricCard
              label="Next full moon"
              value={`${lunar.daysUntilFullMoon.toFixed(1)} days`}
              sub={`${(lunar.phaseFraction * 100).toFixed(1)}% of current cycle`}
            />

            <MetricCard
              label="Light travelled"
              value={`${cosmic.lightYearsTraveledFromBirthSignal.toFixed(4)} ly`}
              sub={`${(cosmic.lightKmFromBirthSignal / 1_000_000_000_000).toFixed(2)} trillion km`}
            />

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">

            {planetary.map((p) => (
              <div
                key={p.name}
                className="rounded-xl border border-border/70 p-5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className={cn(
                    'text-xs font-semibold uppercase tracking-wider',
                    p.accentColor
                  )}>
                    {p.name}
                  </p>

                  <p className="mt-2 text-2xl font-semibold font-mono tabular-nums">
                    {p.age.toFixed(5)}
                    <span className="text-xs text-muted-foreground ml-1">
                      years
                    </span>
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    1 year = {p.orbitalDays.toLocaleString('en-US')} Earth days
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-xs text-muted-foreground">
                    Next orbit
                  </p>
                  <p className="mt-2 text-sm font-semibold tabular-nums">
                    {p.daysUntilNextBirthday.toFixed(1)}d
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDateOnly(
                      p.nextBirthdayDate.getTime(),
                      telemetry.resolvedTimeZone
                    )}
                  </p>
                </div>
              </div>
            ))}

          </div>
        </section>

        {/* THE HUMAN SIDE */}
        <section className="py-12 space-y-7 border-t border-border/70">

          <SectionHeading
            eyebrow="04 · Human biology"
            title="The human side"
            description="Estimated biological activity over my lifetime, using average human rates. These are statistical estimates, not personal measurements."
            icon={<Activity className="h-4 w-4" />}
            right={
              <span className="text-xs text-muted-foreground">
                Based on population averages
              </span>
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">

            <MetricCard
              label="Estimated heartbeats"
              value={Math.floor(physiology.heartbeats).toLocaleString('en-US')}
              sub="Based on approximately 72 beats per minute"
            />

            <MetricCard
              label="Estimated breaths"
              value={Math.floor(physiology.breaths).toLocaleString('en-US')}
              sub="Based on approximately 16 breaths per minute"
            />

            <MetricCard
              label="Estimated blinks"
              value={Math.floor(physiology.blinks).toLocaleString('en-US')}
              sub="Based on approximately 15 blinks per awake minute"
            />

            <MetricCard
              label="Estimated sleep"
              value={`${Math.floor(physiology.sleepHours).toLocaleString('en-US')} hours`}
              sub={`Approximately ${physiology.sleepYears.toFixed(2)} years asleep`}
            />

          </div>

          {/* LIFE GRID */}
          <div className="rounded-xl border border-border/70 p-5 sm:p-6 space-y-5">

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">
                  My first {lifeGridTotalYears} years
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Each square represents one year.
                </p>
              </div>

              <p className="text-sm font-semibold text-accent tabular-nums">
                {livedPctOf90.toFixed(2)}%
              </p>
            </div>

            <div className="grid grid-cols-10 sm:grid-cols-15 md:grid-cols-18 gap-1.5">
              {Array.from(
                { length: lifeGridTotalYears },
                (_, yearIdx) => {
                  const isLived = yearIdx < exact.years
                  const isCurrent = yearIdx === exact.years

                  return (
                    <div
                      key={yearIdx}
                      title={`My Age ${yearIdx} (${birthDate.year + yearIdx})`}
                      className={cn(
                        'aspect-square rounded-sm border flex items-center justify-center text-[9px] sm:text-[10px] font-mono tabular-nums',
                        isLived &&
                          'bg-accent/80 border-accent text-accent-foreground',
                        isCurrent &&
                          'bg-accent/20 border-accent text-foreground ring-1 ring-accent',
                        !isLived &&
                          !isCurrent &&
                          'bg-secondary/50 border-border/60 text-muted-foreground/60'
                      )}
                    >
                      {yearIdx}
                    </div>
                  )
                }
              )}
            </div>

            <div className="flex flex-wrap gap-5 text-xs text-muted-foreground">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-accent" />
                Years lived
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm border border-accent bg-accent/20" />
                Current year
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm border border-border bg-secondary" />
                Future years
              </span>
            </div>
          </div>
        </section>

        {/* BIRTH DETAILS */}
        <section className="py-12 space-y-7 border-t border-border/70">

          <SectionHeading
            eyebrow="05 · Birth information"
            title="Birth details & technical data"
            description="Calendar, cultural and computational representations of my date of birth."
            icon={<Terminal className="h-4 w-4" />}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* BIRTH PROFILE */}
            <div className="rounded-xl border border-border/70 p-5 sm:p-6">

              <div className="flex items-center gap-2 mb-5">
                <Sparkles className="h-4 w-4 text-accent" />
                <h3 className="text-sm font-semibold">
                  My birth profile
                </h3>
              </div>

              <DetailRow label="Date of birth" value={`${fullMonthName} ${birthDate.day}, ${birthDate.year}`} />
              <DetailRow label="Day of week" value={profile.dayOfWeek} />
              <DetailRow label="Day of year" value={`${profile.dayOfYear} / ${profile.daysInBirthYear} (${profile.birthYearPct.toFixed(2)}%)`} />
              <DetailRow label="ISO week" value={profile.isoWeek} />
              <DetailRow label="Leap year context" value={profile.leapContext} />
              <DetailRow label="Generation" value={profile.generation} />
              <DetailRow label="Western zodiac" value={profile.westernZodiac} />
              <DetailRow label="Chinese zodiac" value={profile.chineseZodiac} />
              <DetailRow label="Birthstone" value={birthstone || profile.birthstoneFlower} />
              <DetailRow label="Birth flower" value={birthFlower || '—'} />

            </div>

            {/* DEVELOPER DATA */}
            <div className="rounded-xl border border-border/70 p-5 sm:p-6">

              <div className="flex items-center gap-2 mb-5">
                <Compass className="h-4 w-4 text-accent" />
                <h3 className="text-sm font-semibold">
                  Technical representations
                </h3>
              </div>

              <div className="space-y-3">

                {[
                  [
                    'Unix birth timestamp',
                    `${Math.floor(telemetry.birthMs / 1000)} s`,
                  ],
                  [
                    'ISO-8601 duration',
                    telemetry.isoDuration,
                  ],
                  [
                    'Julian day at birth',
                    telemetry.julianDayAtBirth.toFixed(5),
                  ],
                  [
                    'Age in hexadecimal',
                    `0x${totalSecInt.toString(16).toUpperCase()}`,
                  ],
                  [
                    'Age in binary',
                    `0b${totalSecInt.toString(2)}`,
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-lg bg-secondary/40 p-3"
                  >
                    <p className="text-xs text-muted-foreground">
                      {label}
                    </p>

                    <p className="mt-1 text-sm font-mono font-medium break-all">
                      {value}
                    </p>
                  </div>
                ))}

              </div>
            </div>
          </div>

          {/* BIRTHDAY CALENDAR */}
          <div className="rounded-xl border border-border/70 p-5 sm:p-6">

            <div className="flex items-center gap-2 mb-5">
              <Calendar className="h-4 w-4 text-accent" />
              <div>
                <h3 className="text-sm font-semibold">
                  My birthday through the years
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  How {fullMonthName} {birthDate.day} falls on the calendar.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">

              {telemetry.birthdayTable.map((row) => (
                <div
                  key={row.year}
                  className={cn(
                    'rounded-lg border p-3',
                    row.status === 'current'
                      ? 'border-accent/50 bg-accent/[0.06]'
                      : 'border-border/70'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold tabular-nums">
                      {row.year}
                    </span>

                    <span className="text-xs text-muted-foreground">
                      Age {row.age}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {row.weekday.slice(0, 3)}
                    </span>

                    {row.isLeapYear && (
                      <span className="text-[10px] text-accent font-semibold">
                        LEAP
                      </span>
                    )}
                  </div>
                </div>
              ))}

            </div>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  )
}
