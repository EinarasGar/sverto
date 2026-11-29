import {
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react"
import { useMutation } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input"
import { EyeIcon, EyeOffIcon } from "lucide-react"

import { UsersApiFactory } from "@/api"
import { signInWithPassword } from "@/auth/impl/database-session"
import { api } from "@/lib/api"
import { Stack } from "@/components/primitives"
import { focusFirstInvalid } from "@/features/settings/form-issues"

import { AuthMessages } from "./auth-errors"
import {
  hasErrors,
  serverCredentialErrors,
  validateSignIn,
  validateSignUp,
  type CredentialErrors,
} from "./validation"

const NO_ERRORS: CredentialErrors = { fieldErrors: {}, formErrors: [] }

function Errors({ messages }: { messages: readonly string[] | undefined }) {
  return messages === undefined || messages.length === 0 ? null : (
    <FieldError match>{messages.join(" ")}</FieldError>
  )
}

function PasswordField({
  name,
  label,
  description,
  value,
  onValueChange,
  autoComplete,
  disabled,
  errors,
}: {
  name: string
  label: string
  description?: string
  value: string
  onValueChange: (value: string) => void
  autoComplete: "current-password" | "new-password"
  disabled: boolean
  errors: readonly string[] | undefined
}) {
  return (
    <Field
      name={name}
      invalid={errors !== undefined && errors.length > 0}
      disabled={disabled}
    >
      <FieldLabel>{label}</FieldLabel>
      <PasswordInput
        value={value}
        onValueChange={onValueChange}
        autoComplete={autoComplete}
      >
        <PasswordInputControl />
        <PasswordInputToggle aria-label={`Show ${label.toLowerCase()}`}>
          {(state) => (state.visible ? <EyeOffIcon /> : <EyeIcon />)}
        </PasswordInputToggle>
      </PasswordInput>
      {description === undefined ? null : (
        <FieldDescription>{description}</FieldDescription>
      )}
      <Errors messages={errors} />
    </Field>
  )
}

function CredentialForm({
  title,
  formRef,
  footer,
  children,
}: {
  title: string
  formRef: RefObject<HTMLFormElement | null>
  footer: ReactNode
  children: ReactNode
}) {
  return (
    <Stack gap={6}>
      <h1>{title}</h1>
      <Stack
        render={
          <form
            ref={formRef}
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
            }}
          />
        }
      >
        {children}
      </Stack>
      {footer}
    </Stack>
  )
}

export function DatabaseSignIn() {
  const formRef = useRef<HTMLFormElement>(null)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [localErrors, setLocalErrors] = useState<CredentialErrors>(NO_ERRORS)

  const signIn = useMutation({
    mutationFn: () => signInWithPassword({ username, password }),
    meta: { suppressGlobalError: true },
  })

  const serverErrors =
    signIn.error === null ? NO_ERRORS : serverCredentialErrors(signIn.error)
  const busy = signIn.isPending || signIn.isSuccess

  const submit = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    const next = validateSignIn({ username, password })
    setLocalErrors(next)
    if (hasErrors(next)) return undefined
    return signIn.mutateAsync().catch(() => {
      focusFirstInvalid(formRef.current, "password")
    })
  }

  return (
    <CredentialForm
      title="Sign in to Sverto"
      formRef={formRef}
      footer={
        <p>
          No Sverto account yet? <Link to="/signup">Create one</Link>
        </p>
      }
    >
      <AuthMessages
        messages={[...localErrors.formErrors, ...serverErrors.formErrors]}
        error={signIn.error}
        endpoint="sign-in"
      />
      <Field
        name="username"
        invalid={serverErrors.fieldErrors.username !== undefined}
        disabled={busy}
      >
        <FieldLabel>Username</FieldLabel>
        <Input
          value={username}
          onValueChange={setUsername}
          autoComplete="username"
        />
        <Errors messages={serverErrors.fieldErrors.username} />
      </Field>
      <PasswordField
        name="password"
        label="Password"
        value={password}
        onValueChange={setPassword}
        autoComplete="current-password"
        disabled={busy}
        errors={serverErrors.fieldErrors.password}
      />
      <Button
        type="submit"
        data-variant="solid"
        disabled={signIn.isSuccess}
        onClick={submit}
      >
        Sign in
      </Button>
    </CredentialForm>
  )
}

export function DatabaseSignUp() {
  const formRef = useRef<HTMLFormElement>(null)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [localErrors, setLocalErrors] = useState<CredentialErrors>(NO_ERRORS)

  const signUp = useMutation({
    mutationFn: async () => {
      await api(UsersApiFactory).postUser({ username, password })
      await signInWithPassword({ username, password })
    },
    meta: { suppressGlobalError: true },
  })

  const serverErrors =
    signUp.error === null ? NO_ERRORS : serverCredentialErrors(signUp.error)
  const busy = signUp.isPending || signUp.isSuccess

  const submit = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    const next = validateSignUp({ username, password, confirmPassword })
    setLocalErrors(next)
    if (hasErrors(next)) {
      focusFirstInvalid(formRef.current)
      return undefined
    }
    return signUp.mutateAsync().catch(() => {
      focusFirstInvalid(formRef.current, "username")
    })
  }

  return (
    <CredentialForm
      title="Create your Sverto account"
      formRef={formRef}
      footer={
        <p>
          Already have a Sverto account? <Link to="/login">Sign in</Link>
        </p>
      }
    >
      <AuthMessages
        messages={[...localErrors.formErrors, ...serverErrors.formErrors]}
        error={signUp.error}
        endpoint="sign-up"
      />
      <Field
        name="username"
        invalid={serverErrors.fieldErrors.username !== undefined}
        disabled={busy}
      >
        <FieldLabel>Username</FieldLabel>
        <Input
          value={username}
          onValueChange={setUsername}
          autoComplete="username"
        />
        <Errors messages={serverErrors.fieldErrors.username} />
      </Field>
      <PasswordField
        name="password"
        label="Password"
        description="8 to 200 characters."
        value={password}
        onValueChange={setPassword}
        autoComplete="new-password"
        disabled={busy}
        errors={[
          ...(localErrors.fieldErrors.password ?? []),
          ...(serverErrors.fieldErrors.password ?? []),
        ]}
      />
      <PasswordField
        name="confirmPassword"
        label="Confirm password"
        value={confirmPassword}
        onValueChange={setConfirmPassword}
        autoComplete="new-password"
        disabled={busy}
        errors={localErrors.fieldErrors.confirmPassword}
      />
      <Button
        type="submit"
        data-variant="solid"
        disabled={signUp.isSuccess}
        onClick={submit}
      >
        Create Sverto account
      </Button>
    </CredentialForm>
  )
}
