'use client'

import { useState } from 'react'
import { Mail, CheckCircle2, AlertCircle, ArrowRight, Loader2, ShieldCheck, Zap } from 'lucide-react'
import { toast } from 'sonner'

export function Newsletter() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!email || loading) return

    setLoading(true)
    setStatus(null)

    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await res.json()

      if (res.ok) {
        setStatus({
          type: 'success',
          message: 'You’re in! Check your inbox for the welcome note.',
        })
        toast.success('Subscribed!')
        try {
          localStorage.setItem('newsletter_subscribed', 'true')
        } catch {}
        setEmail('')
      } else {
        const errorMsg = data.error || 'Something went wrong. Double-check your email and try again.'
        setStatus({ type: 'error', message: errorMsg })
        toast.error(errorMsg)
      }
    } catch {
      const errorMsg = 'Couldn’t connect right now. Check your internet and try again.'
      setStatus({ type: 'error', message: errorMsg })
      toast.error(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section
      aria-labelledby="newsletter-heading"
      className="relative overflow-hidden rounded-[22px] border-[1.5px] border-border bg-marigold-soft p-6 sm:p-8 md:p-9 shadow-tactile-md"
    >
      <div className="relative z-10 max-w-xl space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-[1.5px] border-border bg-card text-foreground text-[11px] font-mono font-bold uppercase tracking-wider">
          <Mail className="h-3.5 w-3.5 text-tangerine" aria-hidden="true" />
          <span>Newsletter</span>
        </div>

        <h2
          id="newsletter-heading"
          className="font-display text-2xl md:text-3xl font-extrabold tracking-tight text-foreground"
        >
          Occasional notes for your <span className="hero-highlight">inbox</span>
        </h2>

        <p
          id="newsletter-description"
          className="text-sm md:text-base leading-relaxed text-muted-foreground font-sans"
        >
          Cool tools I find, experiments I break, and things worth sharing. No spam, no weekly filler —
          just the good stuff once in a while.
        </p>

        {status?.type === 'success' ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-3 p-4 rounded-2xl border-[1.5px] border-border bg-lime text-[#16161A] space-y-1.5"
          >
            <div className="flex items-center gap-2 font-display font-bold text-sm">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{status.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatus(null)}
              className="text-xs font-mono font-bold underline underline-offset-4 pl-7 cursor-pointer"
            >
              Add another email →
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            aria-describedby="newsletter-description"
            className="space-y-3 pt-1"
          >
            <div className="flex flex-col sm:flex-row gap-2.5">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (status?.type === 'error') setStatus(null)
                }}
                placeholder="you@domain.com"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                required
                aria-required="true"
                aria-invalid={status?.type === 'error' ? true : undefined}
                disabled={loading}
                className="flex-1 bg-card text-foreground px-4 py-3 text-sm font-sans rounded-full border-[1.5px] border-border focus:outline-none focus:shadow-[3px_3px_0_var(--cobalt)] transition-all placeholder:text-muted-foreground/70 disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={loading || !email.trim()}
                aria-busy={loading}
                className="inline-flex items-center justify-center gap-2 bg-tangerine text-[#16161A] px-6 py-3 font-display font-bold text-sm rounded-full border-[1.5px] border-border shadow-tactile-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-md active:translate-x-0 active:translate-y-0 transition-all disabled:opacity-50 shrink-0 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Joining...</span>
                  </>
                ) : (
                  <>
                    <span>Join free</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>

            {status?.type === 'error' && (
              <div
                id="newsletter-error-message"
                role="alert"
                className="flex items-center gap-2 text-xs font-semibold text-destructive pt-1"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{status.message}</span>
              </div>
            )}
          </form>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-[11px] font-mono text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-tangerine" aria-hidden="true" />
            <span>~1–2 emails a month</span>
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
            <span>No spam, ever</span>
          </span>
        </div>
      </div>
    </section>
  )
}
