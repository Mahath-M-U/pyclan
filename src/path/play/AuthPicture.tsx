import { FlowView } from '../../auth/AuthPage'
import { methodById } from '../../auth/methods'

/** A sign-in with fixed settings, message by message. */
export function AuthPicture({ method, settings }: { method: string; settings: Record<string, string> }) {
  const m = methodById(method)
  return <FlowView method={m} settings={settings} flow={m.run(settings)} />
}
