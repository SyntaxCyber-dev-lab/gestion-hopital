const express = require('express')
const router = express.Router()
const db = require('../db')

router.get('/', (req, res) => {
  const { Sexe } = req.query

  if (Sexe) {
    db.query('SELECT * FROM patient WHERE Sexe = ? ORDER BY Id_Patient DESC', [Sexe], (err, results) => {
      if (err) return res.status(500).json({ error: err.message })
      res.json(results)
    })
    return
  }

  db.query('SELECT * FROM patient ORDER BY Id_Patient DESC', (err, results) => {
    if (err) return res.status(500).json({ error: err.message })
    res.json(results)
  })
})

router.get('/:Id_Patient', (req, res) => {
  const { Id_Patient } = req.params
  db.query('SELECT * FROM patient WHERE Id_Patient = ?', [Number(Id_Patient)], (err, results) => {
    if (err) return res.status(500).json({ error: err.message })
    if (results.length === 0) return res.status(404).json({ error: 'Patient introuvable' })
    res.json(results[0])
  })
})

router.post('/', (req, res) => {
  const { Nom, Prenom, Sexe, Tel, Adresse, Email, Date_enregistrement } = req.body
  const dateEnreg = Date_enregistrement || new Date().toISOString().slice(0, 10)
  const sql =
    'INSERT INTO patient (Nom, Prenom, Sexe, Tel, Adresse, Email, Date_enregistrement) VALUES (?, ?, ?, ?, ?, ?, ?)'

  db.query(sql, [Nom, Prenom, Sexe, Tel, Adresse, Email, dateEnreg], (err, result) => {
    if (err) return res.status(500).json({ error: err.message })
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

router.put('/:Id_Patient', (req, res) => {
  const { Id_Patient } = req.params
  const { Nom, Prenom, Sexe, Tel, Adresse, Email, Date_enregistrement } = req.body
  const sql =
    'UPDATE patient SET Nom = ?, Prenom = ?, Sexe = ?, Tel = ?, Adresse = ?, Email = ?, Date_enregistrement = ? WHERE Id_Patient = ?'

  db.query(
    sql,
    [Nom, Prenom, Sexe, Tel, Adresse, Email, Date_enregistrement, Number(Id_Patient)],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message })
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
    }
  )
})

router.delete('/:Id_Patient', (req, res) => {
  const { Id_Patient } = req.params
  db.query('DELETE FROM patient WHERE Id_Patient = ?', [Number(Id_Patient)], (err, result) => {
    if (err) return res.status(500).json({ error: err.message })
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Patient introuvable' })
    res.json({ message: 'Patient supprimé !' })
  })
})

module.exports = router
