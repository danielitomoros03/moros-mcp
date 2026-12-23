import {initializeApp} from 'firebase/app'
import {initializeAuth, inMemoryPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, signOut} from 'firebase/auth'
import {HOSTED_FIREBASE} from './config.ts'

const auth = initializeAuth(initializeApp(HOSTED_FIREBASE), {
  persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver
})
const button = document.querySelector('button')
const message = document.querySelector('[role=status]')
button.onclick = async () => {
  button.disabled = true
  try {
    let body = {}
    if (button.dataset.action === 'link') {
      message.textContent = 'Selecciona tu cuenta de Google…'
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const { user } = await signInWithPopup(auth, provider)
      body = { session: user.refreshToken }
    }
    const result = await fetch('/connection', {
      method: button.dataset.action === 'link' ? 'POST' : 'DELETE',
      headers: { 'content-type': 'application/json', 'x-tablero': 'connect' },
      body: JSON.stringify(body)
    })
    if (!result.ok) throw Error('connection')
    location.reload()
  } catch (err) {
    message.textContent = err.code === 'auth/popup-blocked' ?
      'Permite las ventanas emergentes y vuelve a intentarlo.' :
      err.code === 'auth/popup-closed-by-user' ? 'Cancelaste el inicio de sesión.' :
      'No se pudo completar la conexión. Abre el sitio en tu navegador e inténtalo de nuevo.'
  } finally {
    await signOut(auth)
    button.disabled = false
  }
}
