const express = require('express')
const cors = require('cors')
const config = require('./config')

const app = express()

app.disable('x-powered-by') // ne pas annoncer "Express" dans les en-têtes
app.use(cors({ origin: config.corsOrigin }))
app.use(express.json())

// Si aucun corps JSON n'est envoyé, req.body vaut {} (avant : plantage 500)
app.use((req, res, next) => {
  if (req.body === undefined || req.body === null) req.body = {}
  next()
})

app.use('/api/utilisateurs', require('./routes/utilisateur'))
app.use('/api/patients', require('./routes/patient'))
app.use('/api/consultations', require('./routes/consultation'))
app.use('/api/prescriptions', require('./routes/prescription'))

// Route inconnue : réponse JSON (avant : page HTML)
app.use((req, res) => {
  res.status(404).json({ error: `Route introuvable : ${req.method} ${req.originalUrl}` })
})

// Gestionnaire d'erreurs global : toujours du JSON, jamais la pile d'appels
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Corps JSON invalide' })
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Corps de requête trop volumineux' })
  }
  console.error('Erreur inattendue :', err)
  res.status(err.status || 500).json({ error: 'Erreur serveur' })
})

app.listen(config.port, () => console.log(`🏥 Server Start on http://localhost:${config.port}`))
