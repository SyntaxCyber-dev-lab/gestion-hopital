const express = require('express')
const router = express.Router()
const db = require('../db')
const { estTexteNonVide, erreur400, verifierIdParam, erreurSQL } = require('../outils')

const ROLES = ['Administrateur', 'Medecin', 'Secretaire']

router.post('/login', (req, res) => {
  const { nomUtilisateur, motPasse } = req.body
  if (typeof nomUtilisateur !== 'string' || typeof motPasse !== 'string') {
    return erreur400(res, 'nomUtilisateur et motPasse sont requis (texte)')
  }
  const sql = 'SELECT Id_Utilisateur, nomUtilisateur, role FROM utilisateur WHERE nomUtilisateur = ? AND motPasse = ?'

  db.query(sql, [nomUtilisateur, motPasse], (err, results) => {
    if (err) return erreurSQL(res, err)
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
      if (err) return erreurSQL(res, err)
      res.json(results)
    })
    return
  }

  db.query('SELECT Id_Utilisateur, nomUtilisateur, role FROM utilisateur', (err, results) => {
    if (err) return erreurSQL(res, err)
    res.json(results)
  })
})

router.get('/:Id_Utilisateur', verifierIdParam('Id_Utilisateur'), (req, res) => {
  const { Id_Utilisateur } = req.params
  db.query(
    'SELECT Id_Utilisateur, nomUtilisateur, role FROM utilisateur WHERE Id_Utilisateur = ?',
    [Number(Id_Utilisateur)],
    (err, results) => {
      if (err) return erreurSQL(res, err)
      if (results.length === 0) return res.status(404).json({ error: 'Utilisateur introuvable' })
      res.json(results[0])
    }
  )
})

router.post('/', (req, res) => {
  const { nomUtilisateur, motPasse, role } = req.body

  if (!estTexteNonVide(nomUtilisateur)) return erreur400(res, 'nomUtilisateur est requis')
  if (!estTexteNonVide(motPasse)) return erreur400(res, 'motPasse est requis')
  if (!ROLES.includes(role)) return erreur400(res, `role doit être : ${ROLES.join(', ')}`)

  // Refuse deux comptes avec le même nom (fonctionne même sans contrainte UNIQUE en base)
  db.query('SELECT Id_Utilisateur FROM utilisateur WHERE nomUtilisateur = ?', [nomUtilisateur], (err, existants) => {
    if (err) return erreurSQL(res, err)
    if (existants.length > 0) return res.status(409).json({ error: 'Ce nom d utilisateur existe déjà' })

    const sql = 'INSERT INTO utilisateur (nomUtilisateur, motPasse, role) VALUES (?, ?, ?)'
    db.query(sql, [nomUtilisateur, motPasse, role], (err, result) => {
      if (err) return erreurSQL(res, err)
      res.status(201).json({
        Id_Utilisateur: result.insertId,
        nomUtilisateur,
        role,
        message: 'Utilisateur enregistré avec succès !'
      })
    })
  })
})

router.put('/:Id_Utilisateur', verifierIdParam('Id_Utilisateur'), (req, res) => {
  const { Id_Utilisateur } = req.params
  const { nomUtilisateur, motPasse, role } = req.body

  // Mise à jour partielle : seuls les champs envoyés sont modifiés
  // (avant : un champ absent était remis à NULL).
  const champs = []
  const valeurs = []

  if (nomUtilisateur !== undefined) {
    if (!estTexteNonVide(nomUtilisateur)) return erreur400(res, 'nomUtilisateur ne peut pas être vide')
    champs.push('nomUtilisateur = ?')
    valeurs.push(nomUtilisateur)
  }
  if (motPasse !== undefined && motPasse !== null && motPasse !== '') {
    if (typeof motPasse !== 'string' || motPasse.trim() === '') {
      return erreur400(res, 'motPasse doit être un texte non vide')
    }
    champs.push('motPasse = ?')
    valeurs.push(motPasse)
  }
  if (role !== undefined) {
    if (!ROLES.includes(role)) return erreur400(res, `role doit être : ${ROLES.join(', ')}`)
    champs.push('role = ?')
    valeurs.push(role)
  }
  if (champs.length === 0) return erreur400(res, 'Aucun champ à modifier')

  const id = Number(Id_Utilisateur)

  const modifier = () => {
    const sql = `UPDATE utilisateur SET ${champs.join(', ')} WHERE Id_Utilisateur = ?`
    db.query(sql, [...valeurs, id], (err, result) => {
      if (err) return erreurSQL(res, err)
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Utilisateur introuvable' })
      res.json({
        Id_Utilisateur: id,
        nomUtilisateur,
        role,
        message: 'Utilisateur modifié avec succès !'
      })
    })
  }

  if (nomUtilisateur === undefined) return modifier()

  db.query(
    'SELECT Id_Utilisateur FROM utilisateur WHERE nomUtilisateur = ? AND Id_Utilisateur <> ?',
    [nomUtilisateur, id],
    (err, existants) => {
      if (err) return erreurSQL(res, err)
      if (existants.length > 0) return res.status(409).json({ error: 'Ce nom d utilisateur existe déjà' })
      modifier()
    }
  )
})

router.delete('/:Id_Utilisateur', verifierIdParam('Id_Utilisateur'), (req, res) => {
  const { Id_Utilisateur } = req.params
  db.query('DELETE FROM utilisateur WHERE Id_Utilisateur = ?', [Number(Id_Utilisateur)], (err, result) => {
    if (err) return erreurSQL(res, err)
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Utilisateur introuvable' })
    res.json({ message: 'Utilisateur supprimé !' })
  })
})

module.exports = router
