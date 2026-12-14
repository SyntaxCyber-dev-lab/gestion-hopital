const express = require('express')
const router = express.Router()
const db = require('../db')
const {
  dateDuJour,
  estDateValide,
  estIdentifiant,
  estTexteNonVide,
  estVide,
  erreur400,
  verifierIdParam,
  erreurSQL
} = require('../outils')

const SELECT_CONSULTATION = `
    SELECT
      c.no_Consultation,
      c.Id_Patient,
      p.Nom,
      p.Prenom,
      p.Sexe,
      p.Tel AS Tel_Patient,
      c.Nom_Prenom_medecin,
      c.Telephone,
      c.Poids,
      c.Taille_cm,
      c.Diagnostique,
      c.Date_Consultation
    FROM consultation c
    LEFT JOIN patient p ON c.Id_Patient = p.Id_Patient
`

// Poids / taille : vide = null ; sinon un nombre strictement positif. Renvoie undefined si invalide.
function mesure(valeur) {
  if (estVide(valeur)) return null
  const n = Number(valeur)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

// Contrôles communs à POST et PUT (seulement sur les champs envoyés).
function verifierConsultation(body) {
  if (body.Id_Patient !== undefined && !estIdentifiant(body.Id_Patient)) {
    return 'Id_Patient doit être un identifiant de patient (nombre entier positif)'
  }
  if (body.Nom_Prenom_medecin !== undefined && !estTexteNonVide(body.Nom_Prenom_medecin)) {
    return 'Nom_Prenom_medecin ne peut pas être vide'
  }
  if (body.Telephone !== undefined && !estTexteNonVide(body.Telephone)) {
    return 'Telephone ne peut pas être vide'
  }
  if (body.Poids !== undefined && mesure(body.Poids) === undefined) {
    return 'Poids doit être un nombre positif'
  }
  if (body.Taille_cm !== undefined && mesure(body.Taille_cm) === undefined) {
    return 'Taille_cm doit être un nombre positif'
  }
  if (!estVide(body.Date_Consultation) && !estDateValide(body.Date_Consultation)) {
    return 'Date_Consultation doit être une date valide au format AAAA-MM-JJ'
  }
  return null
}

router.get('/', (req, res) => {
  const { Id_Patient, Date_Consultation } = req.query

  if (Id_Patient && !estIdentifiant(Id_Patient)) return erreur400(res, 'Id_Patient invalide')
  if (Date_Consultation && !estDateValide(Date_Consultation)) {
    return erreur400(res, 'Date_Consultation doit être au format AAAA-MM-JJ')
  }

  let sql = SELECT_CONSULTATION + ' WHERE 1=1'
  const params = []

  if (Id_Patient) {
    sql += ' AND c.Id_Patient = ?'
    params.push(Number(Id_Patient))
  }
  if (Date_Consultation) {
    sql += ' AND c.Date_Consultation = ?'
    params.push(Date_Consultation)
  }

  sql += ' ORDER BY c.Date_Consultation DESC, c.no_Consultation DESC'

  db.query(sql, params, (err, results) => {
    if (err) return erreurSQL(res, err)
    res.json(results)
  })
})

router.get('/:no_Consultation', verifierIdParam('no_Consultation'), (req, res) => {
  const { no_Consultation } = req.params
  const sql = SELECT_CONSULTATION + ' WHERE c.no_Consultation = ?'

  db.query(sql, [Number(no_Consultation)], (err, results) => {
    if (err) return erreurSQL(res, err)
    if (results.length === 0) return res.status(404).json({ error: 'Consultation introuvable' })
    res.json(results[0])
  })
})

router.post('/', (req, res) => {
  const { Id_Patient, Nom_Prenom_medecin, Telephone, Poids, Taille_cm, Diagnostique, Date_Consultation } =
    req.body

  if (Id_Patient === undefined) return erreur400(res, 'Id_Patient est requis')
  if (Nom_Prenom_medecin === undefined) return erreur400(res, 'Nom_Prenom_medecin est requis')
  if (Telephone === undefined) return erreur400(res, 'Telephone est requis')
  const probleme = verifierConsultation(req.body)
  if (probleme) return erreur400(res, probleme)

  const dateCons = Date_Consultation || dateDuJour()
  const poidsVal = mesure(Poids)
  const tailleVal = mesure(Taille_cm)

  const sql = `
    INSERT INTO consultation
      (Id_Patient, Nom_Prenom_medecin, Telephone, Poids, Taille_cm, Diagnostique, Date_Consultation)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `

  db.query(
    sql,
    [Number(Id_Patient), Nom_Prenom_medecin, Telephone, poidsVal, tailleVal, Diagnostique, dateCons],
    (err, result) => {
      if (err) {
        if (err.code === 'ER_NO_REFERENCED_ROW_2') {
          return res.status(404).json({ error: 'Patient introuvable' })
        }
        return erreurSQL(res, err)
      }
      res.status(201).json({
        no_Consultation: result.insertId,
        Id_Patient: Number(Id_Patient),
        Nom_Prenom_medecin,
        Telephone,
        Poids: poidsVal,
        Taille_cm: tailleVal,
        Diagnostique,
        Date_Consultation: dateCons,
        message: 'Consultation enregistrée avec succès !'
      })
    }
  )
})

router.put('/:no_Consultation', verifierIdParam('no_Consultation'), (req, res) => {
  const { no_Consultation } = req.params
  const probleme = verifierConsultation(req.body)
  if (probleme) return erreur400(res, probleme)

  // Mise à jour partielle : seuls les champs envoyés sont modifiés
  // (avant : Poids, Taille_cm, Diagnostique ou la date absents étaient effacés).
  const CHAMPS = ['Id_Patient', 'Nom_Prenom_medecin', 'Telephone', 'Poids', 'Taille_cm', 'Diagnostique', 'Date_Consultation']
  const envoyes = CHAMPS.filter((champ) => req.body[champ] !== undefined)
  if (envoyes.length === 0) return erreur400(res, 'Aucun champ à modifier')

  const normaliser = (champ, valeur) => {
    if (champ === 'Id_Patient') return Number(valeur)
    if (champ === 'Poids' || champ === 'Taille_cm') return mesure(valeur)
    if (champ === 'Date_Consultation' && valeur === '') return null
    return valeur
  }
  const valeurs = envoyes.map((c) => normaliser(c, req.body[c]))
  const reponse = {}
  envoyes.forEach((c, i) => (reponse[c] = valeurs[i]))

  const sql = `UPDATE consultation SET ${envoyes.map((c) => `${c} = ?`).join(', ')} WHERE no_Consultation = ?`

  db.query(sql, [...valeurs, Number(no_Consultation)], (err, result) => {
    if (err) {
      if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(404).json({ error: 'Patient introuvable' })
      }
      return erreurSQL(res, err)
    }
    if (result.affectedRows === 0)
      return res.status(404).json({ error: 'Consultation introuvable' })
    res.json({
      no_Consultation: Number(no_Consultation),
      Id_Patient: reponse.Id_Patient,
      Nom_Prenom_medecin: reponse.Nom_Prenom_medecin,
      Telephone: reponse.Telephone,
      Poids: reponse.Poids,
      Taille_cm: reponse.Taille_cm,
      Diagnostique: reponse.Diagnostique,
      Date_Consultation: reponse.Date_Consultation,
      message: 'Consultation modifiée avec succès !'
    })
  })
})

router.delete('/:no_Consultation', verifierIdParam('no_Consultation'), (req, res) => {
  const { no_Consultation } = req.params
  db.query(
    'DELETE FROM consultation WHERE no_Consultation = ?',
    [Number(no_Consultation)],
    (err, result) => {
      if (err) return erreurSQL(res, err)
      if (result.affectedRows === 0)
        return res.status(404).json({ error: 'Consultation introuvable' })
      res.json({ message: 'Consultation supprimée !' })
    }
  )
})

module.exports = router
