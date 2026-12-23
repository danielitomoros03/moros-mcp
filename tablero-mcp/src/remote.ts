import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { loadConfig } from './config.js'
import { remoteServer } from './http.js'
import { googleSessions } from './google-session.js'

const config = loadConfig()
const auth = getAuth(initializeApp({ projectId: config.firebase.projectId }))
remoteServer({
  origin: process.env.PUBLIC_ORIGIN ?? '',
  issuer: process.env.AUTH0_ISSUER ?? '',
  clientId: process.env.AUTH0_CLIENT_ID ?? '',
  sessionForGoogleId: googleSessions(auth, config),
}).listen(Number(process.env.PORT ?? 8080), '0.0.0.0')
