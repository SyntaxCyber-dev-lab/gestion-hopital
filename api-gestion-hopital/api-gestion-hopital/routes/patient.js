const express = require('express')
const router = express.Router()
const db = require('../db')
const {
  dateDuJour,
  estDateValide,
  estTexteNonVide,
  estVide,
  erreur400,
  verifierIdParam,
  erreurSQL
} = require('../outils')

const CHAMPS = ['Nom', 'Prenom', 'Sexe', 'Tel', 'Adresse', 'Email', 'Date_enregistrement']

// Contrôles communs à POST et PUT. Renvoie un message d'erreur, ou null si tout va bien.
function verifierPatient(body) {
  if (!estVide(body.Date_enregistrement) && !estDateValide(body.Date_enregistrement)) {
    return 'Date_enregistrement doit être une date valide au format AAAA-MM-JJ'
  }
  if (!estVide(body.Email) && (typeof body.Email !== 'string' || !body.Email.includes('@'))) {
    return 'Email invalide'
  }
  return null
}

router.get('/', (req, res) => {
  const { Sexe } = req.query

  if (Sexe) {
    db.query('SELECT * FROM patient WHERE Sexe = ? ORDER BY Id_Patient DESC', [Sexe], (err, results) => {
      if (err) return erreurSQL(res, err)
      res.json(results)
    })
    return
  }

  db.query('SELECT * FROM patient ORDER BY Id_Patient DESC', (err, results) => {
    if (err) return erreurSQL(res, err)
    res.json(results)
  })
})

router.get('/:Id_Patient', verifierIdParam('Id_Patient'), (req, res) => {
  const { Id_Patient } = req.params
  db.query('SELECT * FROM patient WHERE Id_Patient = ?', [Number(Id_Patient)], (err, results) => {
    if (err) return erreurSQL(res, err)
    if (results.length === 0) return res.status(404).json({ error: 'Patient introuvable' })
    res.json(results[0])
  })
})

router.post('/', (req, res) => {
  const { Nom, Prenom, Sexe, Tel, Adresse, Email, Date_enregistrement } = req.body

  if (!estTexteNonVide(Nom)) return erreur400(res, 'Nom est requis')
  if (!estTexteNonVide(Prenom)) return erreur400(res, 'Prenom est requis')
  const probleme = verifierPatient(req.body)
  if (probleme) return erreur400(res, probleme)

  const dateEnreg = Date_enregistrement || dateDuJour()
  const sql =
    'INSERT INTO patient (Nom, Prenom, Sexe, Tel, Adresse, Email, Date_enregistrement) VALUES (?, ?, ?, ?, ?, ?, ?)'

  db.query(sql, [Nom, Prenom, Sexe, Tel, Adresse, Email, dateEnreg], (err, result) => {
    if (err) return erreurSQL(res, err)
    res.status(201).json({
      Id_Patient: result.insertId,
      Nom,
      Prenom,
      Sexe,
      Tel,
      Adresse,
      Email,
      Date_enregistrement: dateEnreg,
      message: 'Patient enregistré avec succès !'
    })
  })
})

router.put('/:Id_Patient', verifierIdParam('Id_Patient'), (req, res) => {
  const { Id_Patient } = req.params
  const { Nom, Prenom, Sexe, Tel, Adresse, Email, Date_enregistrement } = req.body

  if (Nom !== undefined && !estTexteNonVide(Nom)) return erreur400(res, 'Nom ne peut pas être vide')
  if (Prenom !== undefined && !estTexteNonVide(Prenom)) return erreur400(res, 'Prenom ne peut pas être vide')
  const probleme = verifierPatient(req.body)
  if (probleme) return erreur400(res, probleme)

  // Mise à jour partielle : seuls les champs envoyés sont modifiés
  // (avant : un champ absent, par ex. Date_enregistrement, était effacé).
  const envoyes = CHAMPS.filter((champ) => req.body[champ] !== undefined)
  if (envoyes.length === 0) return erreur400(res, 'Aucun champ à modifier')

  const sql = `UPDATE patient SET ${envoyes.map((c) => `${c} = ?`).join(', ')} WHERE Id_Patient = ?`
  const valeurs = envoyes.map((c) => (req.body[c] === '' && c === 'Date_enregistrement' ? null : req.body[c]))

  db.query(sql, [...valeurs, Number(Id_Patient)], (err, result) => {
    if (err) return erreurSQL(res, err)
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Patient introuvable' })
    res.json({
      Id_Patient: Number(Id_Patient),
      Nom,
      Prenom,
      Sexe,
      Tel,
      Adresse,
      Email,
      Date_enregistrement,
      message: 'Patient modifié avec succès !'
    })
  })
})

router.delete('/:Id_Patient', verifierIdParam('Id_Patient'), (req, res) => {
  const { Id_Patient } = req.params
  db.query('DELETE FROM patient WHERE Id_Patient = ?', [Number(Id_Patient)], (err, result) => {
    if (err) return erreurSQL(res, err)
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Patient introuvable' })
    res.json({ message: 'Patient supprimé !' })
  })
})

module.exports = router
