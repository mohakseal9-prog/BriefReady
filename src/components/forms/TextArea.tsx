import type { TextareaHTMLAttributes } from 'react';
export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...props} className={`control textarea ${props.className ?? ''}`}/>; }
