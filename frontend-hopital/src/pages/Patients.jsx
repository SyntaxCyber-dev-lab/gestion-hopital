import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

import { API_BASE, appelerApi, dateDuJour, formatDate } from '../config'

const API_URL = `${API_BASE}/patients`

function Patients({ utilisateur }) {
  const peutModifier =
    utilisateur.role === 'Administrateur' || utilisateur.role === 'Secretaire'

  const [patients, setPatients] = useState([])
  const [filtreSexe, setFiltreSexe] = useState('')
  const [idEnEdition, setIdEnEdition] = useState(null)

  const [Nom, setNom] = useState('')
  const [Prenom, setPrenom] = useState('')
  const [Sexe, setSexe] = useState('Masculin')
  const [Tel, setTel] = useState('')
  const [Adresse, setAdresse] = useState('')
  const [Email, setEmail] = useState('')
  const [Date_enregistrement, setDateEnregistrement] = useState('')

  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')

  // Augmenter ce compteur relance le chargement de la liste
  const [rafraichir, setRafraichir] = useState(0)
  const chargerPatients = () => setRafraichir((n) => n + 1)

  // Se relance au chargement, à chaque changement de filtreSexe et après chaque modification
  useEffect(() => {
    let actif = true // évite de mettre à jour une page déjà quittée
    const url = filtreSexe ? `${API_URL}?Sexe=${encodeURIComponent(filtreSexe)}` : API_URL
    appelerApi(url).then((res) => {
      if (!actif) return
      setPatients(Array.isArray(res.data) ? res.data : [])
      if (!res.ok) setErreur(res.data.error || 'Erreur de chargement')
    })
    return () => {
      actif = false
    }
  }, [filtreSexe, rafraichir])

  function reinitialiserForm() {
    setIdEnEdition(null)
    setNom('')
    setPrenom('')
    setSexe('Masculin')
    setTel('')
    setAdresse('')
    setEmail('')
    setDateEnregistrement('')
  }

  function commencerEdition(p) {
    setIdEnEdition(p.Id_Patient)
    setNom(p.Nom || '')
    setPrenom(p.Prenom || '')
    setSexe(p.Sexe || 'Masculin')
    setTel(p.Tel || '')
    setAdresse(p.Adresse || '')
    setEmail(p.Email || '')
    setDateEnregistrement(formatDate(p.Date_enregistrement))
    setMessage('')
    setErreur('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setErreur('')

    const payload = {
      Nom,
      Prenom,
      Sexe,
      Tel,
      Adresse,
      Email,
      Date_enregistrement: Date_enregistrement || dateDuJour()
    }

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
    chargerPatients()
  }

  async function handleDelete(id) {
    if (!window.confirm('Supprimer ce patient ?')) return
    setMessage('')
    setErreur('')

    const res = await appelerApi(`${API_URL}/${id}`, { method: 'DELETE' })
    const data = res.data

    if (!res.ok) {
      setErreur(
        res.status === 409
          ? 'Impossible de supprimer : ce patient possède des consultations liées.'
          : res.data.error || 'Erreur lors de la suppression'
      )
      return
    }

    setMessage(data.message)
    chargerPatients()
  }

  return (
    <div className="page">
      <div className="header-bar">
        <h2>Gestion des Patients</h2>
        <Link className="btn-secondary" to="/dashboard">
          ← Tableau de bord
        </Link>
      </div>

      {message && <p className="msg-ok">{message}</p>}
      {erreur && <p className="msg-err">{erreur}</p>}

      {peutModifier && (
        <form className="card-form" onSubmit={handleSubmit}>
          <h3>{idEnEdition ? `Modifier le patient #${idEnEdition}` : 'Nouveau patient'}</h3>
          <div className="form-grid">
            <input
              type="text"
              placeholder="Nom"
              value={Nom}
              onChange={(e) => setNom(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Prénom"
              value={Prenom}
              onChange={(e) => setPrenom(e.target.value)}
              required
            />
            <select value={Sexe} onChange={(e) => setSexe(e.target.value)}>
              <option value="Masculin">Masculin</option>
              <option value="Féminin">Féminin</option>
            </select>
            <input
              type="text"
              placeholder="Téléphone"
              maxLength={20}
              value={Tel}
              onChange={(e) => setTel(e.target.value)}
            />
            <input
              type="text"
              placeholder="Adresse"
              value={Adresse}
              onChange={(e) => setAdresse(e.target.value)}
            />
            <input
              type="email"
              placeholder="Email"
              value={Email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              type="date"
              value={Date_enregistrement}
              onChange={(e) => setDateEnregistrement(e.target.value)}
            />
          </div>
          <div className="actions">
            <button type="submit">{idEnEdition ? 'Enregistrer' : 'Ajouter'}</button>
            {idEnEdition && (
              <button type="button" className="btn-secondary" onClick={reinitialiserForm}>
                Annuler
              </button>
            )}
          </div>
        </form>
      )}

      <div className="filter-bar">
        <label>Filtrer par sexe :</label>
        <select value={filtreSexe} onChange={(e) => setFiltreSexe(e.target.value)}>
          <option value="">Tous</option>
          <option value="Masculin">Masculin</option>
          <option value="Féminin">Féminin</option>
        </select>
      </div>

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Nom & Prénom</th>
            <th>Sexe</th>
            <th>Tél</th>
            <th>Email</th>
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {patients.map((p) => (
            <tr key={p.Id_Patient}>
              <td>{p.Id_Patient}</td>
              <td>
                {p.Nom} {p.Prenom}
              </td>
              <td>{p.Sexe}</td>
              <td>{p.Tel}</td>
              <td>{p.Email}</td>
              <td>{formatDate(p.Date_enregistrement)}</td>
              <td className="actions">
                <Link className="btn-link" to={`/consultations?patient=${p.Id_Patient}`}>
                  Consultations
                </Link>
                {peutModifier && (
                  <>
                    <button onClick={() => commencerEdition(p)}>Modifier</button>
                    <button className="btn-danger" onClick={() => handleDelete(p.Id_Patient)}>
                      Supprimer
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default Patients