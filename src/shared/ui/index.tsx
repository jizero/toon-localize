import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from 'react'
import s from './ui.module.css'

export { Icon, type IconName } from './Icon'

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

export function Button({ variant = 'primary', className, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'link' | 'tag' }) {
  return <button className={cx(s.button, s[variant], className)} {...props} />
}

export function Badge({ className, ...props }: ComponentProps<'span'>) {
  return <span className={cx(s.badge, className)} {...props} />
}

/** Section heading with an optional trailing meta line. */
export function Title({ as: Tag = 'h2', meta, children, className }:
  { as?: 'h2' | 'h3', meta?: ReactNode, children: ReactNode, className?: string }) {
  return <Tag className={cx(s.title, className)}>{children}{meta != null && <small>{meta}</small>}</Tag>
}

export type Tone = 'muted' | 'success' | 'danger'
export function Text({ tone, className, ...props }: ComponentProps<'span'> & { tone?: Tone }) {
  return <span className={cx(tone && s[tone], className)} {...props} />
}

export function TextField({ label, ...props }: ComponentProps<'textarea'> & { label: ReactNode }) {
  return <label className={s.field}>{label}<textarea {...props} /></label>
}
