// Configuration de l'API.
// Les valeurs par défaut sont celles du guide (XAMPP : root sans mot de passe).
// Pour les changer, copiez .env.example en .env et modifiez-le : aucun module à installer.

if (typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile() // lit le fichier .env s'il existe (Node.js 20.12 ou plus récent)
  } catch {
    // pas de fichier .env : on garde les valeurs par défaut
  }
}

const env = process.env

module.exports = {
  port: Number(env.PORT) || 3000,
  corsOrigin: env.CORS_ORIGIN || '*',
  timeZone: env.TZ_HOPITAL || 'America/Port-au-Prince',
  db: {
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT) || 3306,
    user: env.DB_USER || 'root',
    password: env.DB_PASSWORD || '',
    database: env.DB_NAME || 'gestion_hopital'
  }
}
