import type {ButtonHTMLAttributes,ReactNode} from 'react';
import clsx from 'clsx';import {twMerge} from 'tailwind-merge';
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>{variant?:'primary'|'secondary';icon?:ReactNode}
export function Button({variant='primary',icon,children,className,...props}:ButtonProps){return <button className={twMerge(clsx('inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-60',variant==='primary'&&'bg-teal text-navy shadow-sm hover:bg-gold',variant==='secondary'&&'border border-border bg-surface text-text hover:bg-surfaceLight'),className)} {...props}>{icon}{children}</button>}
