import * as React from 'react'

import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'file:text-foreground placeholder:text-muted-foreground/70 selection:bg-lime selection:text-[#16161A] h-10 w-full min-w-0 rounded-[10px] border-[1.5px] border-border bg-background px-3.5 py-2 text-sm text-foreground transition-all outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:bg-card focus-visible:shadow-[3px_3px_0_var(--cobalt)]',
        'aria-invalid:border-destructive aria-invalid:shadow-[3px_3px_0_var(--destructive)]',
        className
      )}
      {...props}
    />
  )
}

export { Input }
