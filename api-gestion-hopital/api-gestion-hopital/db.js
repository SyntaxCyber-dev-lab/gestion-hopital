const mysql = require('mysql2')

const con = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'gestion_hopital'
})

con.connect((err) => {
  if (err) {
    console.error('Erreur connexion MySQL :', err.message)
    return
  }
  console.log('Connecté à MySQL (gestion_hopital)')
})

module.exports = con
