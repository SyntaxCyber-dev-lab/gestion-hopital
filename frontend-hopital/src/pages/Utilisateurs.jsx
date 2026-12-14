import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

import { API_BASE, appelerApi } from '../config'

const API_URL = `${API_BASE}/utilisateurs`

function Utilisateurs() {
  const [utilisateurs, setUtilisateurs] = useState([])
  const [filtreRole, setFiltreRole] = useState('')
  const [idEnEdition, setIdEnEdition] = useState(null)

  const [nomUtilisateur, setNomUtilisateur] = useState('')
  const [motPasse, setMotPasse] = useState('')
  const [role, setRole] = useState('Medecin')

  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')

  // Augmenter ce compteur relance le chargement de la liste
  const [rafraichir, setRafraichir] = useState(0)
  const chargerUtilisateurs = () => setRafraichir((n) => n + 1)

  useEffect(() => {
    let actif = true // évite de mettre à jour une page déjà quittée
    const url = filtreRole ? `${API_URL}?role=${encodeURIComponent(filtreRole)}` : API_URL
    appelerApi(url).then((res) => {
      if (!actif) return
      setUtilisateurs(Array.isArray(res.data) ? res.data : [])
      if (!res.ok) setErreur(res.data.error || 'Erreur de chargement')
    })
    return () => {
      actif = false
    }
  }, [filtreRole, rafraichir])

  function reinitialiserForm() {
    setIdEnEdition(null)
    setNomUtilisateur('')
    setMotPasse('')
    setRole('Medecin')
  }

  function commencerEdition(u) {
    setIdEnEdition(u.Id_Utilisateur)
    setNomUtilisateur(u.nomUtilisateur)
    setMotPasse('') // Vide = on conserve l'ancien mot de passe
    setRole(u.role)
    setMessage('')
    setErreur('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setErreur('')

    const payload = { nomUtilisateur, role }
    if (motPasse.trim() !== '') payload.motPasse = motPasse

    const url = idEnEdition ? `${API_URL}/${idEnEdition}` : API_URL
    const method = idEnEdition ? 'PUT' : 'POST'

    const res = await appelerApi(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    const data = res.data

    if (!res.ok) {
      setErreur(data.error || 'Erreur lors de la sauvegarde')
      return
    }

    setMessage(data.message)
    reinitialiserForm()
    chargerUtilisateurs()
  }

  async function handleDelete(id) {
    if (!window.confirm('Supprimer cet utilisateur ?')) return
    setMessage('')
    setErreur('')

    const res = await appelerApi(`${API_URL}/${id}`, { method: 'DELETE' })
    const data = res.data

    if (!res.ok) {
      setErreur(data.error || 'Erreur lors de la suppression')
      return
    }

    setMessage(data.message)
    chargerUtilisateurs()
  }

  return (
    <div className="page">
      <div className="header-bar">
        <h2>Gestion des Utilisateurs</h2>
        <Link className="btn-secondary" to="/dashboard">
          ← Tableau de bord
        </Link>
      </div>

      {message && <p className="msg-ok">{message}</p>}
      {erreur && <p className="msg-err">{erreur}</p>}

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>{idEnEdition ? `Modifier utilisateur #${idEnEdition}` : 'Nouvel utilisateur'}</h3>
        <div className="form-grid">
          <input
            type="text"
            placeholder="Nom d'utilisateur"
            value={nomUtilisateur}
            onChange={(e) => setNomUtilisateur(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder={
              idEnEdition ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe'
            }
            value={motPasse}
            onChange={(e) => setMotPasse(e.target.value)}
            required={!idEnEdition}
          />
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="Administrateur">Administrateur</option>
            <option value="Medecin">Medecin</option>
            <option value="Secretaire">Secretaire</option>
          </select>
        </div>
        <div className="actions">
          <button type="submit">{idEnEdition ? 'Enregistrer' : 'Créer'}</button>
          {idEnEdition && (
            <button type="button" className="btn-secondary" onClick={reinitialiserForm}>
              Annuler
            </button>
          )}
        </div>
      </form>

      <div className="filter-bar">
        <label>Filtrer par rôle :</label>
        <select value={filtreRole} onChange={(e) => setFiltreRole(e.target.value)}>
          <option value="">Tous</option>
          <option value="Administrateur">Administrateur</option>
          <option value="Medecin">Medecin</option>
          <option value="Secretaire">Secretaire</option>
        </select>
      </div>

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Nom d'utilisateur</th>
            <th>Rôle</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {utilisateurs.map((u) => (
            <tr key={u.Id_Utilisateur}>
              <td>{u.Id_Utilisateur}</td>
              <td>{u.nomUtilisateur}</td>
              <td>{u.role}</td>
              <td className="actions">
                <button onClick={() => commencerEdition(u)}>Modifier</button>
                <button className="btn-danger" onClick={() => handleDelete(u.Id_Utilisateur)}>
                  Supprimer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default Utilisateurs