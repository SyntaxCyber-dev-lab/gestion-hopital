// Petites fonctions partagées par toutes les routes.
const config = require('./config')

// ---------- Dates

// Date du jour au format AAAA-MM-JJ dans le fuseau de l'hôpital (Haïti par défaut).
// Avant : new Date().toISOString() donnait la date UTC, donc le lendemain après 19 h en Haïti.
function dateDuJour() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: config.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date())
}

// Vrai si la valeur est une date AAAA-MM-JJ qui existe vraiment (refuse 2026-13-45).
function estDateValide(valeur) {
  if (typeof valeur !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return false
  const d = new Date(valeur + 'T00:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === valeur
}

// ---------- Contrôles simples

// Identifiant entier strictement positif (1, 2, 3...) ; accepte aussi "12".
function estIdentifiant(valeur) {
  const n = Number(valeur)
  return valeur !== null && valeur !== '' && Number.isInteger(n) && n > 0
}

function estTexteNonVide(valeur) {
  return typeof valeur === 'string' && valeur.trim() !== ''
}

// Champ facultatif : absent (undefined), null ou chaîne vide.
function estVide(valeur) {
  return valeur === undefined || valeur === null || valeur === ''
}

// Envoie une réponse 400 avec un message clair.
function erreur400(res, message) {
  return res.status(400).json({ error: message })
}

// Middleware : refuse un identifiant d'URL non numérique (avant : erreur SQL 500).
function verifierIdParam(nomParam) {
  return (req, res, next) => {
    if (!estIdentifiant(req.params[nomParam])) {
      return erreur400(res, `${nomParam} invalide : un nombre entier positif est attendu`)
    }
    next()
  }
}

// ---------- Erreurs SQL

// Traduit une erreur MySQL en réponse HTTP claire, sans révéler la structure de la base.
// Le détail technique reste visible dans le terminal du serveur.
function erreurSQL(res, err) {
  switch (err.code) {
    case 'ER_NO_REFERENCED_ROW_2':
    case 'ER_NO_REFERENCED_ROW':
      return res.status(400).json({ error: "L'élément lié (patient ou consultation) n'existe pas" })
    case 'ER_ROW_IS_REFERENCED_2':
    case 'ER_ROW_IS_REFERENCED':
      return res.status(409).json({
        error: 'Suppression impossible : des éléments liés existent (supprimez-les d abord)'
      })
    case 'ER_DUP_ENTRY':
      return res.status(409).json({ error: 'Cette valeur existe déjà' })
    case 'ER_DATA_TOO_LONG':
      return res.status(400).json({ error: 'Valeur trop longue pour un des champs' })
    case 'ER_BAD_NULL_ERROR':
      return res.status(400).json({ error: 'Un champ obligatoire est manquant' })
    case 'ER_TRUNCATED_WRONG_VALUE':
    case 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD':
    case 'ER_WRONG_VALUE':
      return res.status(400).json({ error: 'Valeur invalide pour un des champs' })
    case 'ECONNREFUSED':
    case 'PROTOCOL_CONNECTION_LOST':
    case 'ER_ACCESS_DENIED_ERROR':
    case 'ER_BAD_DB_ERROR':
    case 'ETIMEDOUT':
      console.error('Base de données indisponible :', err.code, err.message)
      return res.status(503).json({ error: 'Base de données indisponible, réessayez plus tard' })
    default:
      console.error('Erreur SQL :', err.code, err.message)
      return res.status(500).json({ error: 'Erreur serveur' })
  }
}

module.exports = {
  dateDuJour,
  estDateValide,
  estIdentifiant,
  estTexteNonVide,
  estVide,
  erreur400,
  verifierIdParam,
  erreurSQL
}
