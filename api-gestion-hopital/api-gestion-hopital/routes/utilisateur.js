const express = require('express')
const router = express.Router()
const db = require('../db')

router.post('/login', (req, res) => {
  const { nomUtilisateur, motPasse } = req.body
  const sql = 'SELECT Id_Utilisateur, nomUtilisateur, role FROM utilisateur WHERE nomUtilisateur = ? AND motPasse = ?'

  db.query(sql, [nomUtilisateur, motPasse], (err, results) => {
    if (err) return res.status(500).json({ error: err.message })
    if (results.length === 0) {
      return res.status(401).json({ error: 'Nom d utilisateur ou mot de passe incorrect' })
    }
    res.json({
      utilisateur: results[0],
      message: 'Connexion réussie !'
    })
  })
})

router.get('/', (req, res) => {
  const { role } = req.query

  if (role) {
    db.query('SELECT Id_Utilisateur, nomUtilisateur, role FROM utilisateur WHERE role = ?', [role], (err, results) => {
      if (err) return res.status(500).json({ error: err.message })
      res.json(results)
    })
    return
  }

  db.query('SELECT Id_Utilisateur, nomUtilisateur, role FROM utilisateur', (err, results) => {
    if (err) return res.status(500).json({ error: err.message })
    res.json(results)
  })
})

router.get('/:Id_Utilisateur', (req, res) => {
  const { Id_Utilisateur } = req.params
  db.query(
    'SELECT Id_Utilisateur, nomUtilisateur, role FROM utilisateur WHERE Id_Utilisateur = ?',
    [Number(Id_Utilisateur)],
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message })
      if (results.length === 0) return res.status(404).json({ error: 'Utilisateur introuvable' })
      res.json(results[0])
    }
  )
})

router.post('/', (req, res) => {
  const { nomUtilisateur, motPasse, role } = req.body
  const sql = 'INSERT INTO utilisateur (nomUtilisateur, motPasse, role) VALUES (?, ?, ?)'

  db.query(sql, [nomUtilisateur, motPasse, role], (err, result) => {
    if (err) return res.status(500).json({ error: err.message })
    res.status(201).json({
      Id_Utilisateur: result.insertId,
      nomUtilisateur,
      role,
      message: 'Utilisateur enregistré avec succès !'
    })
  })
})

router.put('/:Id_Utilisateur', (req, res) => {
  const { Id_Utilisateur } = req.params
  const { nomUtilisateur, motPasse, role } = req.body

  if (motPasse && motPasse.trim() !== '') {
    const sql = 'UPDATE utilisateur SET nomUtilisateur = ?, motPasse = ?, role = ? WHERE Id_Utilisateur = ?'
    db.query(sql, [nomUtilisateur, motPasse, role, Number(Id_Utilisateur)], (err, result) => {
      if (err) return res.status(500).json({ error: err.message })
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Utilisateur introuvable' })
      res.json({
        Id_Utilisateur: Number(Id_Utilisateur),
        nomUtilisateur,
        role,
        message: 'Utilisateur modifié avec succès !'
      })
    })
    return
  }

  const sql = 'UPDATE utilisateur SET nomUtilisateur = ?, role = ? WHERE Id_Utilisateur = ?'
  db.query(sql, [nomUtilisateur, role, Number(Id_Utilisateur)], (err, result) => {
    if (err) return res.status(500).json({ error: err.message })
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Utilisateur introuvable' })
    res.json({
      Id_Utilisateur: Number(Id_Utilisateur),
      nomUtilisateur,
      role,
      message: 'Utilisateur modifié avec succès !'
    })
  })
})

router.delete('/:Id_Utilisateur', (req, res) => {
  const { Id_Utilisateur } = req.params
  db.query('DELETE FROM utilisateur WHERE Id_Utilisateur = ?', [Number(Id_Utilisateur)], (err, result) => {
    if (err) return res.status(500).json({ error: err.message })
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Utilisateur introuvable' })
    res.json({ message: 'Utilisateur supprimé !' })
  })
})

module.exports = router
