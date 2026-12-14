// Tests automatiques des exemples du guide d'utilisation.
// Prérequis : MySQL démarré, base importée, API lancée (npm start) dans un autre terminal.
// Lancement : npm test
// Les tests créent leurs propres données puis les suppriment.

const { test } = require('node:test')
const assert = require('node:assert/strict')

const API = process.env.API_URL || 'http://localhost:3000/api'

async function appel(methode, chemin, corps) {
  const options = { method: methode, headers: {} }
  if (corps !== undefined) {
    options.headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(corps)
  }
  const res = await fetch(API + chemin, options)
  return { status: res.status, data: await res.json() }
}

const suffixe = Date.now() // noms uniques pour ne pas gêner les données existantes

test('Utilisateurs : connexion, création, lecture, modification, suppression', async () => {
  let r = await appel('POST', '/utilisateurs/login', { nomUtilisateur: 'admin', motPasse: 'admin123' })
  assert.equal(r.status, 200)
  assert.equal(r.data.utilisateur.role, 'Administrateur')
  assert.equal(r.data.utilisateur.motPasse, undefined, 'le mot de passe ne doit jamais être renvoyé')

  r = await appel('POST', '/utilisateurs/login', { nomUtilisateur: 'admin', motPasse: 'faux' })
  assert.equal(r.status, 401)

  const nom = `dr.test.${suffixe}`
  r = await appel('POST', '/utilisateurs', { nomUtilisateur: nom, motPasse: 'pass2026', role: 'Medecin' })
  assert.equal(r.status, 201)
  const id = r.data.Id_Utilisateur

  r = await appel('POST', '/utilisateurs', { nomUtilisateur: nom, motPasse: 'x', role: 'Medecin' })
  assert.equal(r.status, 409, 'un doublon de nom doit être refusé')

  r = await appel('GET', `/utilisateurs/${id}`)
  assert.equal(r.status, 200)
  assert.equal(r.data.nomUtilisateur, nom)

  r = await appel('PUT', `/utilisateurs/${id}`, { role: 'Secretaire' })
  assert.equal(r.status, 200)
  r = await appel('GET', `/utilisateurs/${id}`)
  assert.equal(r.data.nomUtilisateur, nom, 'un PUT partiel conserve les autres champs')
  assert.equal(r.data.role, 'Secretaire')

  r = await appel('DELETE', `/utilisateurs/${id}`)
  assert.equal(r.status, 200)
  r = await appel('GET', `/utilisateurs/${id}`)
  assert.equal(r.status, 404)
  r = await appel('GET', '/utilisateurs/abc')
  assert.equal(r.status, 400)
})

test('Patients, consultations et prescriptions : parcours complet du guide', async () => {
  // Patient
  let r = await appel('POST', '/patients', {
    Nom: 'Jean', Prenom: `Marc-${suffixe}`, Sexe: 'Masculin', Tel: '+509 3712-3456',
    Adresse: 'Delmas 33, Port-au-Prince', Email: 'marc.jean@exemple.com', Date_enregistrement: '2026-12-08'
  })
  assert.equal(r.status, 201)
  const idPatient = r.data.Id_Patient

  r = await appel('GET', `/patients/${idPatient}`)
  assert.equal(r.status, 200)

  r = await appel('POST', '/patients', {})
  assert.equal(r.status, 400, 'Nom et Prenom sont requis')

  // Consultation
  r = await appel('POST', '/consultations', {
    Id_Patient: idPatient, Nom_Prenom_medecin: 'Dr. Claire Pierre', Telephone: '+509 3845-6789',
    Poids: 72.5, Taille_cm: 175, Diagnostique: 'Hypertension légère', Date_Consultation: '2026-12-08'
  })
  assert.equal(r.status, 201)
  const noCons = r.data.no_Consultation

  r = await appel('GET', `/consultations?Id_Patient=${idPatient}&Date_Consultation=2026-12-08`)
  assert.equal(r.status, 200)
  assert.equal(r.data.length, 1)
  assert.equal(r.data[0].Nom, 'Jean', 'la jointure patient doit être présente')

  r = await appel('PUT', `/consultations/${noCons}`, { Diagnostique: 'Hypertension contrôlée' })
  assert.equal(r.status, 200)
  r = await appel('GET', `/consultations/${noCons}`)
  assert.equal(r.data.Poids, 72.5, 'un PUT partiel conserve le poids')

  // Prescriptions
  const p500 = 'Paracétamol 500mg : 1 comprimé matin et soir pendant 5 jours'
  const p1000 = 'Paracétamol 1000mg : 1 comprimé toutes les 8 heures pendant 3 jours'
  r = await appel('POST', '/prescriptions', { no_consultation: noCons, prescription: p500 })
  assert.equal(r.status, 201)
  r = await appel('POST', '/prescriptions', { no_consultation: noCons, prescription: 'Repos' })
  assert.equal(r.status, 201)

  r = await appel('PUT', '/prescriptions', { no_consultation: noCons, prescription: 'ÉCRASÉ' })
  assert.equal(r.status, 400, 'sans ancienne_prescription, 2 prescriptions ne doivent pas être écrasées')

  r = await appel('PUT', '/prescriptions', { no_consultation: noCons, ancienne_prescription: p500, prescription: p1000 })
  assert.equal(r.status, 200)

  r = await appel('DELETE', `/consultations/${noCons}`)
  assert.equal(r.status, 409, 'une consultation avec prescriptions ne peut pas être supprimée')

  r = await appel('DELETE', '/prescriptions', { no_consultation: noCons, prescription: p1000 })
  assert.equal(r.status, 200)
  r = await appel('DELETE', '/prescriptions', { no_consultation: noCons })
  assert.equal(r.status, 200)

  // Nettoyage
  r = await appel('DELETE', `/consultations/${noCons}`)
  assert.equal(r.status, 200)
  r = await appel('DELETE', `/patients/${idPatient}`)
  assert.equal(r.status, 200)
})

test('Erreurs : réponses JSON claires', async () => {
  let r = await appel('GET', '/inexistant')
  assert.equal(r.status, 404)
  assert.ok(r.data.error)

  const res = await fetch(API + '/patients', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"Nom": '
  })
  assert.equal(res.status, 400)
  assert.deepEqual(await res.json(), { error: 'Corps JSON invalide' })
})
