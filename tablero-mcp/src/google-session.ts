import type { Auth } from 'firebase-admin/auth'
import { signInWithCustomToken } from 'firebase/auth'
import type { Config } from './config.js'
import { openSession } from './session.js'

export function googleSessions(auth: Auth, config: Config) {
  return async (id: string) => {
    const user = await auth.getUserByProviderUid('google.com', id).catch(error => {
      if (error.code === 'auth/user-not-found') return null
      throw error
    })
    if (!user?.emailVerified || user.disabled) return null
    const token = await auth.createCustomToken(user.uid)
    return openSession(config, client => signInWithCustomToken(client, token))
  }
}
