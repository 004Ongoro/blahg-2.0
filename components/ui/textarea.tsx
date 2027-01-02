import * as React from 'react'

import { cn } from '@/lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'placeholder:text-muted-foreground/70 selection:bg-lime selection:text-[#16161A] flex field-sizing-content min-h-20 w-full rounded-[10px] border-[1.5px] border-border bg-background px-3.5 py-2.5 text-sm text-foreground transition-all outline-none disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:bg-card focus-visible:shadow-[3px_3px_0_var(--cobalt)]',
        'aria-invalid:border-destructive aria-invalid:shadow-[3px_3px_0_var(--destructive)]',
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
