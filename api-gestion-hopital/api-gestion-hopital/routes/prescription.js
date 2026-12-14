const express = require('express')
const router = express.Router()
const db = require('../db')
const { estIdentifiant, estTexteNonVide, erreur400, erreurSQL } = require('../outils')

const LONGUEUR_MAX = 250 // taille de la colonne prescription.prescription

function verifierTexte(res, prescription, nomChamp = 'prescription') {
  if (!estTexteNonVide(prescription)) {
    erreur400(res, `${nomChamp} est requis (texte non vide)`)
    return false
  }
  if (prescription.length > LONGUEUR_MAX) {
    erreur400(res, `${nomChamp} ne doit pas dépasser ${LONGUEUR_MAX} caractères`)
    return false
  }
  return true
}

function verifierConsultation(res, no_consultation) {
  if (!estIdentifiant(no_consultation)) {
    erreur400(res, 'no_consultation est requis (nombre entier positif)')
    return false
  }
  return true
}

router.get('/', (req, res) => {
  const { no_consultation } = req.query

  if (no_consultation && !estIdentifiant(no_consultation)) {
    return erreur400(res, 'no_consultation invalide')
  }

  let sql = `
    SELECT
      pr.no_consultation,
      pr.prescription,
      c.Id_Patient,
      p.Nom,
      p.Prenom,
      c.Nom_Prenom_medecin,
      c.Diagnostique,
      c.Date_Consultation
    FROM prescription pr
    INNER JOIN consultation c ON pr.no_consultation = c.no_Consultation
    LEFT JOIN patient p ON c.Id_Patient = p.Id_Patient
    WHERE 1=1
  `
  const params = []

  if (no_consultation) {
    sql += ' AND pr.no_consultation = ?'
    params.push(Number(no_consultation))
  }

  sql += ' ORDER BY pr.no_consultation DESC'

  db.query(sql, params, (err, results) => {
    if (err) return erreurSQL(res, err)
    res.json(results)
  })
})

router.post('/', (req, res) => {
  const { no_consultation, prescription } = req.body
  if (!verifierConsultation(res, no_consultation)) return
  if (!verifierTexte(res, prescription)) return

  const sql = 'INSERT INTO prescription (no_consultation, prescription) VALUES (?, ?)'

  db.query(sql, [Number(no_consultation), prescription], (err) => {
    if (err) {
      if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(404).json({ error: 'Consultation introuvable' })
      }
      return erreurSQL(res, err)
    }
    res.status(201).json({
      no_consultation: Number(no_consultation),
      prescription,
      message: 'Prescription enregistrée avec succès !'
    })
  })
})

router.put('/', (req, res) => {
  const { no_consultation, ancienne_prescription, prescription } = req.body
  if (!verifierConsultation(res, no_consultation)) return
  if (!verifierTexte(res, prescription)) return

  const reponseOk = () =>
    res.json({
      no_consultation: Number(no_consultation),
      prescription,
      message: 'Prescription modifiée avec succès !'
    })

  if (ancienne_prescription !== undefined) {
    // LIMIT 1 : si la même ordonnance a été saisie deux fois, on n'en modifie qu'une.
    const sql =
      'UPDATE prescription SET prescription = ? WHERE no_consultation = ? AND prescription = ? LIMIT 1'
    db.query(sql, [prescription, Number(no_consultation), ancienne_prescription], (err, result) => {
      if (err) return erreurSQL(res, err)
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Prescription introuvable' })
      reponseOk()
    })
    return
  }

  // Sans ancienne_prescription : autorisé seulement si la consultation n'a qu'UNE prescription.
  // Avant : toutes les prescriptions de la consultation étaient écrasées par le même texte.
  db.query(
    'SELECT COUNT(*) AS nb FROM prescription WHERE no_consultation = ?',
    [Number(no_consultation)],
    (err, lignes) => {
      if (err) return erreurSQL(res, err)
      const nb = lignes[0].nb
      if (nb === 0) return res.status(404).json({ error: 'Prescription introuvable' })
      if (nb > 1) {
        return erreur400(
          res,
          `Cette consultation a ${nb} prescriptions : précisez ancienne_prescription pour choisir laquelle modifier`
        )
      }
      const sql = 'UPDATE prescription SET prescription = ? WHERE no_consultation = ?'
      db.query(sql, [prescription, Number(no_consultation)], (err, result) => {
        if (err) return erreurSQL(res, err)
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Prescription introuvable' })
        reponseOk()
      })
    }
  )
})

router.delete('/', (req, res) => {
  const { no_consultation, prescription } = req.body
  if (!verifierConsultation(res, no_consultation)) return

  if (prescription !== undefined) {
    // LIMIT 1 : supprime une seule ligne même si la même ordonnance existe en double.
    const sql = 'DELETE FROM prescription WHERE no_consultation = ? AND prescription = ? LIMIT 1'
    db.query(sql, [Number(no_consultation), prescription], (err, result) => {
      if (err) return erreurSQL(res, err)
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Prescription introuvable' })
      res.json({ message: 'Prescription supprimée !' })
    })
    return
  }

  // Sans texte : supprime toutes les prescriptions de la consultation (comportement du guide)
  const sql = 'DELETE FROM prescription WHERE no_consultation = ?'
  db.query(sql, [Number(no_consultation)], (err, result) => {
    if (err) return erreurSQL(res, err)
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Prescription introuvable' })
    res.json({ message: 'Prescription supprimée !' })
  })
})

module.exports = router
