import { useId, useState } from 'react'

/** Native constraints, announced inside the form, with focus on the first invalid field. */
export default function useFormValidation() {
  const id = useId()
  const [error, setError] = useState<{ field: string; text: string } | null>(null)
  const validate = (form: HTMLFormElement) => {
    for (const control of Array.from(form.elements)) {
      if (
        (control instanceof HTMLInputElement ||
          control instanceof HTMLSelectElement ||
          control instanceof HTMLTextAreaElement) &&
        control.willValidate &&
        !control.validity.valid
      ) {
        const label = control.labels?.[0]?.textContent?.trim()
        setError({
          field: control.id,
          text: label ? `${label}: ${control.validationMessage}` : control.validationMessage,
        })
        control.focus()
        return false
      }
    }
    setError(null)
    return true
  }
  return {
    validate,
    clear: () => setError(null),
    field: (fieldId: string) => ({
      'aria-invalid': error?.field === fieldId || undefined,
      'aria-describedby': error?.field === fieldId ? id : undefined,
    }),
    message: error ? (
      <p className="field-error" role="alert" id={id}>
        {error.text}
      </p>
    ) : null,
  }
}
