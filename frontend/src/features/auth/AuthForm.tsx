import { useEffect, useRef, useState, type FormEvent } from 'react'
import AuthIcon from './AuthIcon'
import { LEGAL_DOCUMENTS, type LegalDocumentKey } from '../../shared/legal/legal-documents'
import {
  AUTH_CONSENT_FIELDS,
  AUTH_FIELDS,
  toAuthSubmission,
  validateAuth,
  type AuthConsentName,
  type AuthFieldName,
  type AuthMode,
  type AuthSubmitHandler,
  type AuthValues,
} from './auth'

const FIELD_DETAILS = {
  name: { label: 'Nombre completo', placeholder: '¿Cómo te llamas?', autoComplete: 'name', icon: 'user' },
  email: { label: 'Correo electrónico', placeholder: 'nombre@correo.com', autoComplete: 'email', icon: 'mail' },
  password: { label: 'Contraseña', placeholder: 'Tu contraseña', autoComplete: 'current-password', icon: 'lock' },
  confirmPassword: { label: 'Confirmar contraseña', placeholder: 'Repite tu contraseña', autoComplete: 'new-password', icon: 'lock' },
} as const

const CONSENT_CONFIG: ReadonlyArray<{ field: AuthConsentName; docKey: LegalDocumentKey; prefix: string }> = [
  { field: 'termsAccepted', docKey: 'terms', prefix: 'Acepto los ' },
  { field: 'privacyAccepted', docKey: 'privacy', prefix: 'Acepto la política de ' },
  { field: 'forumRulesAccepted', docKey: 'forumRules', prefix: 'Acepto las ' },
]

type Props = {
  mode: AuthMode
  onProgress: (validFields: number) => void
  onSubmit?: AuthSubmitHandler
  onAuthenticated?: () => void
}

export default function AuthForm({ mode, onProgress, onSubmit, onAuthenticated }: Props) {
  const [values, setValues] = useState<AuthValues>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    termsAccepted: false,
    privacyAccepted: false,
    forumRulesAccepted: false,
  })
  const [touched, setTouched] = useState<Partial<Record<AuthFieldName | AuthConsentName, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [visible, setVisible] = useState<Partial<Record<AuthFieldName, boolean>>>({})
  const [openLegalDoc, setOpenLegalDoc] = useState<{ field: AuthConsentName; docKey: LegalDocumentKey } | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const sending = useRef(false)
  const active = useRef(false)
  const errors = validateAuth(values, mode)
  const fields = AUTH_FIELDS[mode]
  const validFields = fields.filter(field => !errors[field]).length
  const visibleErrorCount =
    fields.filter(field => errors[field] && (touched[field] || submitted)).length +
    (mode === 'register'
      ? AUTH_CONSENT_FIELDS.filter(field => errors[field] && (touched[field] || submitted)).length
      : 0)

  useEffect(() => { onProgress(validFields) }, [validFields, onProgress])
  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])
  useEffect(() => {
    if (!openLegalDoc) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenLegalDoc(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openLegalDoc])

  function updateField(field: AuthFieldName, value: string) {
    setValues(current => ({ ...current, [field]: value }))
    setMessage('')
    setSubmitted(false)
  }

  function updateConsent(field: AuthConsentName, checked: boolean) {
    setValues(current => ({ ...current, [field]: checked }))
    setTouched(current => ({ ...current, [field]: true }))
    setMessage('')
    setSubmitted(false)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending.current) return
    setSubmitted(true)
    const allKeys: Array<AuthFieldName | AuthConsentName> =
      mode === 'register' ? [...fields, ...AUTH_CONSENT_FIELDS] : [...fields]
    setTouched(Object.fromEntries(allKeys.map(key => [key, true])))
    setMessage('')
    const firstError = allKeys.find(key => errors[key])
    if (firstError) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${firstError}"]`)?.focus()
      return
    }
    if (!onSubmit) {
      setMessage(mode === 'register'
        ? 'Tus datos cumplen los requisitos. La conexión con el servidor está pendiente; tu cuenta aún no se ha creado.'
        : 'Los campos son válidos. La conexión con el servidor está pendiente; no se ha iniciado sesión.')
      return
    }
    sending.current = true
    setBusy(true)
    try {
      const result = await onSubmit(toAuthSubmission(values, mode))
      if (!active.current) return
      setMessage(result.message)
      if (result.authenticated === true) onAuthenticated?.()
    } catch (err: unknown) {
      if (active.current) setMessage(err instanceof Error ? err.message : 'No pudimos completar la solicitud. Inténtalo de nuevo más tarde.')
    } finally {
      sending.current = false
      if (active.current) setBusy(false)
    }
  }

  const activeDoc = openLegalDoc ? LEGAL_DOCUMENTS[openLegalDoc.docKey] : null

  return <>
    <form className="auth-form" ref={formRef} onSubmit={submit} noValidate aria-label={mode === 'register' ? 'Crear cuenta' : 'Iniciar sesión'} aria-busy={busy}>
      <p className="auth-required">Todos los campos{mode === 'register' ? ' y aceptaciones' : ''} son obligatorios.</p>
      {fields.map(field => {
        const details = FIELD_DETAILS[field]
        const passwordField = field === 'password' || field === 'confirmPassword'
        const error = (submitted || touched[field]) ? errors[field] : undefined
        const inputId = `auth-${mode}-${field}`
        const hintId = field === 'password' && mode === 'register' ? `${inputId}-hint` : undefined
        return <div className="auth-field" key={field}>
          <label htmlFor={inputId}>{details.label}</label>
          <div className={`auth-input-wrap ${error ? 'has-error' : ''}`}>
            <AuthIcon name={details.icon}/>
            <input id={inputId} name={field} type={passwordField ? (visible[field] ? 'text' : 'password') : field === 'email' ? 'email' : 'text'}
              value={values[field]} onChange={event => updateField(field, event.target.value)}
              onBlur={() => setTouched(current => ({ ...current, [field]: true }))}
              placeholder={details.placeholder} required disabled={busy}
              autoComplete={field === 'password' && mode === 'register' ? 'new-password' : details.autoComplete}
              autoCapitalize={passwordField || field === 'email' ? 'none' : 'words'}
              spellCheck={field === 'name'} maxLength={field === 'email' ? 254 : field === 'name' ? 100 : undefined}
              aria-invalid={Boolean(error)} aria-describedby={[hintId, error ? `${inputId}-error` : undefined].filter(Boolean).join(' ') || undefined}/>
            {passwordField && <button className="auth-password-toggle" type="button" onClick={() => setVisible(current => ({ ...current, [field]: !current[field] }))}
              aria-label={`${visible[field] ? 'Ocultar' : 'Mostrar'} ${field === 'confirmPassword' ? 'confirmación de contraseña' : 'contraseña'}`} aria-pressed={Boolean(visible[field])} aria-controls={inputId} disabled={busy}>
              <AuthIcon name={visible[field] ? 'eye' : 'eye-off'}/>
            </button>}
          </div>
          {hintId && <span className="auth-field-hint" id={hintId}>Mínimo 8 caracteres, una letra y un número.</span>}
          {error && <span className="auth-field-error" id={`${inputId}-error`} role="alert">{error}</span>}
        </div>
      })}

      {mode === 'register' && (
        <div className="auth-consents" role="group" aria-labelledby="auth-consents-title">
          <p id="auth-consents-title" className="auth-consents-legend">Consentimientos y normas</p>
          {CONSENT_CONFIG.map(({ field, docKey, prefix }) => {
            const doc = LEGAL_DOCUMENTS[docKey]
            const error = (submitted || touched[field]) ? errors[field] : undefined
            const checkboxId = `auth-register-${field}`
            return (
              <div className={`auth-consent-item ${error ? 'has-error' : ''}`} key={field}>
                <div className="auth-consent-row">
                  <input
                    id={checkboxId}
                    name={field}
                    type="checkbox"
                    checked={values[field]}
                    onChange={event => updateConsent(field, event.target.checked)}
                    disabled={busy}
                    required
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${checkboxId}-error` : undefined}
                  />
                  <label htmlFor={checkboxId}>
                    {prefix}
                    <button
                      type="button"
                      className="auth-consent-link"
                      onClick={() => setOpenLegalDoc({ field, docKey })}
                    >
                      {doc.shortLabel}
                    </button>
                  </label>
                </div>
                {error && <span className="auth-field-error" id={`${checkboxId}-error`} role="alert">{error}</span>}
              </div>
            )
          })}
        </div>
      )}

      <p className="auth-sr-only" role="status" aria-atomic="true">{visibleErrorCount > 0 ? `Revisa ${visibleErrorCount} ${visibleErrorCount === 1 ? 'campo con error' : 'campos con errores'}.` : ''}</p>
      <button className="auth-submit" type="submit" disabled={busy}>
        <AuthIcon name={mode === 'register' ? 'leaf' : 'user'}/>
        {busy ? 'Conectando…' : mode === 'register' ? 'Crear mi cuenta' : 'Iniciar sesión'}
        <AuthIcon name="arrow"/>
      </button>
      <div className={`auth-submit-message ${message ? 'is-visible' : ''}`} role="status" aria-live="polite" aria-atomic="true">{message}</div>
      <p className="auth-connection-note"><AuthIcon name="lock"/> Kawsapacha · Sistema de Cultivo Vivo y Saberes</p>
    </form>

    {activeDoc && openLegalDoc && (
      <div
        className="auth-legal-backdrop"
        role="presentation"
        onClick={event => {
          if (event.target === event.currentTarget) setOpenLegalDoc(null)
        }}
      >
        <div
          className="auth-legal-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-legal-title"
        >
          <header className="auth-legal-header">
            <div>
              <h3 id="auth-legal-title">{activeDoc.title}</h3>
            </div>
            <button
              type="button"
              className="auth-legal-close"
              onClick={() => setOpenLegalDoc(null)}
              aria-label="Cerrar documento legal"
            >
              ×
            </button>
          </header>
          <div className="auth-legal-body">
            <p className="auth-legal-summary">{activeDoc.summary}</p>
            <ol>
              {activeDoc.clauses.map(clause => <li key={clause}>{clause}</li>)}
            </ol>
          </div>
          <footer className="auth-legal-footer">
            <button type="button" className="auth-legal-cancel" onClick={() => setOpenLegalDoc(null)}>
              Cerrar
            </button>
            <button
              type="button"
              className="auth-legal-accept"
              onClick={() => {
                updateConsent(openLegalDoc.field, true)
                setOpenLegalDoc(null)
              }}
            >
              Aceptar y continuar
            </button>
          </footer>
        </div>
      </div>
    )}
  </>
}
