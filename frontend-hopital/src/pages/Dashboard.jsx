import { Link } from 'react-router-dom'

function Dashboard({ utilisateur, onLogout }) {
  const role = utilisateur.role

  return (
    <div className="page">
      <div className="header-bar">
        <div>
          <h2>Tableau de bord</h2>
          <p>
            Connecté : <strong>{utilisateur.nomUtilisateur}</strong> ({role})
          </p>
        </div>
        <button className="btn-danger" onClick={onLogout}>
          Se déconnecter
        </button>
      </div>

      <nav className="menu-grid">
        <Link className="card-link" to="/patients">
          <h3>Patients</h3>
          <p>Consulter et gérer le registre des patients</p>
        </Link>

        <Link className="card-link" to="/consultations">
          <h3>Consultations</h3>
          <p>Enregistrer et suivre les visites médicales</p>
        </Link>

        {(role === 'Administrateur' || role === 'Medecin') && (
          <Link className="card-link" to="/prescriptions">
            <h3>Prescriptions</h3>
            <p>Gérer les ordonnances liées aux consultations</p>
          </Link>
        )}

        {role === 'Administrateur' && (
          <Link className="card-link" to="/utilisateurs">
            <h3>Utilisateurs</h3>
            <p>Créer et administrer les comptes d'accès</p>
          </Link>
        )}
      </nav>
    </div>
  )
}

export default Dashboard