import type {HTMLAttributes} from 'react';import clsx from 'clsx';
export function Card({className,...props}:HTMLAttributes<HTMLElement>){return <section className={clsx('rounded-2xl border border-border bg-surface shadow-card',className)} {...props}/>}
