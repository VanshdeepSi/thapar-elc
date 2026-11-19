import { useId, useState } from 'react'

/** Field errors stay beside their controls; the first invalid control receives focus. */
export function useFormValidation() {
  const id = useId()
  const [errors, setErrors] = useState<Record<string, string>>({})
  return {
    validate(form: HTMLFormElement, next: Record<string, string>) {
      const invalid = Object.entries(next).filter(([, message]) => message)
      setErrors(Object.fromEntries(invalid))
      const first = invalid[0]?.[0]
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return invalid.length === 0
    },
    props(name: string) {
      return {
        name,
        'aria-invalid': errors[name] ? true : undefined,
        'aria-describedby': errors[name] ? `${id}-${name}` : undefined,
      }
    },
    error(name: string) {
      return errors[name] ? (
        <p className="field-error" id={`${id}-${name}`}>
          {errors[name]}
        </p>
      ) : null
    },
    message: Object.values(errors).length
      ? { tone: 'error' as const, text: Object.values(errors).join(' ') }
      : null,
    clear(name: string) {
      setErrors((current) => {
        const next = { ...current }
        delete next[name]
        return next
      })
    },
  }
}

export function httpsError(value: string, label: string) {
  if (!value.trim()) return ''
  try {
    const url = new URL(value.trim())
    if (url.protocol === 'https:' && url.hostname && value.trim().startsWith('https://')) return ''
  } catch {
    // The server independently validates every link too.
  }
  return `${label} link must be an https:// link.`
}

/** Mirrors native required/length constraints while keeping feedback inside the dialog. */
export function requiredErrors(form: HTMLFormElement) {
  const errors: Record<string, string> = {}
  for (const control of form.elements) {
    if (
      !(
        control instanceof HTMLInputElement ||
        control instanceof HTMLSelectElement ||
        control instanceof HTMLTextAreaElement
      ) ||
      control.disabled ||
      !control.name
    )
      continue
    const label = control.labels?.[0]?.textContent ?? control.name
    if (control.required && !control.value.trim()) errors[control.name] = `${label} is required.`
    else if (
      !(control instanceof HTMLSelectElement) &&
      control.value &&
      control.minLength > 0 &&
      control.value.trim().length < control.minLength
    )
      errors[control.name] = `${label} must be at least ${control.minLength} characters.`
  }
  return errors
}
