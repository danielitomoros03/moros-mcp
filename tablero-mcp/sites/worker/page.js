export function page(linked) {
  return `<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tablero · ChatGPT</title>
<style>
*{box-sizing:border-box}body{margin:0;display:grid;min-height:100svh;place-items:center;background:#f2f6f7;color:#163038;font:1.03rem/1.55 system-ui,sans-serif;padding:1.25rem}
main{max-width:34rem;background:white;padding:clamp(1.4rem,6vw,3rem);border:1px solid #dce6e6;border-radius:1.6rem;box-shadow:0 15px 60px #11453e0b}
header{display:flex;align-items:center;font-size:1.35rem;font-weight:720;gap:.7rem}svg{width:2.45rem}
h1{font-size:clamp(1.85rem,5vw,2.4rem);line-height:1.1;letter-spacing:-.035em;margin:2rem 0 1rem}
p{color:#405660}button{background:#076e65;border:none;color:white;padding:1rem;font:inherit;font-weight:650;width:100%;border-radius:.8rem;cursor:pointer}button:hover{background:#055951}button:disabled{opacity:.65}button[data-action=unlink]{background:#fff;color:#88372f;border:1px solid #dbbdb9}
aside{font-size:.91rem;margin:1.5rem 0;color:#425b5e}a{color:#006960;text-underline-offset:3px}footer{font-size:.95rem;display:flex;gap:1rem;flex-wrap:wrap} [role=status]{color:#8f4036}
</style><main><header><svg viewBox="0 0 40 40" fill="white" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#076e65"/><rect x="8" y="9" width="6" height="22" rx="2"/><rect x="17" y="9" width="6" height="12" rx="2"/><rect x="26" y="9" width="6" height="17" rx="2"/></svg>Tablero</header>
<h1>${linked?'Cuenta vinculada':'Conecta Tablero con ChatGPT'}</h1>
<p>${linked?'En ChatGPT, abre Plugins, busca Tablero Kanban en tus plugins personales y selecciona Instalar o Conectar si aparece. En un chat nuevo, prueba «Lista mis tableros».':'Usa la misma cuenta de Google que en Tablero. Podrás consultar pendientes, crear y mover tarjetas, comentar y archivar según tus permisos.'}</p>
<aside>${linked?'Desconectar elimina la sesión guardada en este sitio y detiene las nuevas consultas. Tus tableros y los mensajes anteriores se conservan.':'Al conectar, autorizas a este plugin privado a guardar tu sesión de Firebase cifrada y usarla cuando pidas tareas en ChatGPT. Los resultados pueden incluir comentarios y datos de miembros. Puedes desconectar aquí cuando quieras.'}</aside>
<button data-action="${linked?'unlink':'link'}">${linked?'Desconectar Tablero':'Continuar con Google'}</button>
<p role="status"></p><footer><a href="https://tablero-moros.web.app" target="_blank" rel="noopener">Abrir Tablero</a>${linked?'<a href="https://chatgpt.com/plugins" target="_blank" rel="noopener">Abrir Plugins</a>':''}</footer>
</main><script type="module" src="/client.js"></script></html>`
}
