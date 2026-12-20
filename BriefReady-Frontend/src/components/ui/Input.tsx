import type {InputHTMLAttributes} from 'react';import clsx from 'clsx';
export function Input({className,...props}:InputHTMLAttributes<HTMLInputElement>){return <input className={clsx('h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-sm text-text placeholder:text-muted/70 transition focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20',className)} {...props}/>}
