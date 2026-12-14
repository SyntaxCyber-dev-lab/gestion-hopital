// Adresse de l'API : modifiable dans un fichier .env (VITE_API_URL=...), sinon valeur du guide.
export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

// Date du jour (AAAA-MM-JJ) selon l'horloge locale de l'ordinateur.
// Avant : toISOString() donnait la date UTC, donc le lendemain après 19 h en Haïti.
export function dateDuJour() {
  const d = new Date()
  const mois = String(d.getMonth() + 1).padStart(2, '0')
  const jour = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mois}-${jour}`
}

// Garde seulement AAAA-MM-JJ d'une date renvoyée par l'API
export const formatDate = (d) => (d ? String(d).slice(0, 10) : '')

// Message affiché quand l'API ne répond pas (serveur arrêté, mauvaise adresse...)
export const MSG_API_INJOIGNABLE =
  "Impossible de joindre l'API. Vérifiez que le serveur (npm start) est démarré."

// fetch + lecture du JSON, sans planter si l'API est arrêtée.
// Renvoie { ok, status, data } : on l'utilise comme res.ok / res.data.
export async function appelerApi(url, options) {
  try {
    const res = await fetch(url, options)
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, status: res.status, data }
  } catch {
    return { ok: false, status: 0, data: { error: MSG_API_INJOIGNABLE } }
  }
}
