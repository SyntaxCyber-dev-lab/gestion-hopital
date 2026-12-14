const mysql = require('mysql2')
const config = require('./config')

// Un "pool" garde plusieurs connexions ouvertes et en recrée une
// automatiquement si MySQL redémarre : l'API ne plante plus.
// On l'utilise exactement comme avant : db.query(sql, params, callback)
const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10
})

// Vérification au démarrage (simple message, le serveur démarre quand même)
pool.getConnection((err, connection) => {
  if (err) {
    console.error('Erreur connexion MySQL :', err.message || err.code)
    console.error('→ Vérifiez que MySQL est démarré et que la base gestion_hopital est importée.')
    return
  }
  console.log(`Connecté à MySQL (${config.db.database})`)
  connection.release()
})

module.exports = pool
