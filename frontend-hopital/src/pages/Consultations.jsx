import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { API_BASE, appelerApi, dateDuJour, formatDate } from '../config'

const API_URL = `${API_BASE}/consultations`

function Consultations({ utilisateur }) {
  // Lit le paramètre ?patient=... envoyé depuis la page Patients
  const [searchParams] = useSearchParams()
  const patientInitial = searchParams.get('patient') || ''

  const [consultations, setConsultations] = useState([])
  const [patients, setPatients] = useState([])
  const [filtrePatient, setFiltrePatient] = useState(patientInitial)
  const [filtreDate, setFiltreDate] = useState('')
  const [idEnEdition, setIdEnEdition] = useState(null)

  const [Id_Patient, setIdPatient] = useState(patientInitial)
  const [Nom_Prenom_medecin, setMedecin] = useState('')
  const [Telephone, setTelephone] = useState('')
  const [Poids, setPoids] = useState('')
  const [Taille_cm, setTaille] = useState('')
  const [Diagnostique, setDiagnostique] = useState('')
  const [Date_Consultation, setDateConsultation] = useState('')

  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')

  // Charge la liste des patients 1 seule fois pour le <select>
  useEffect(() => {
    appelerApi(`${API_BASE}/patients`).then((res) =>
      setPatients(Array.isArray(res.data) ? res.data : [])
    )
  }, [])

  // Augmenter ce compteur relance le chargement de la liste
  const [rafraichir, setRafraichir] = useState(0)
  const chargerConsultations = () => setRafraichir((n) => n + 1)

  useEffect(() => {
    let actif = true // évite de mettre à jour une page déjà quittée
    const params = new URLSearchParams()
    if (filtrePatient) params.append('Id_Patient', filtrePatient)
    if (filtreDate) params.append('Date_Consultation', filtreDate)

    const url = params.toString() ? `${API_URL}?${params}` : API_URL
    appelerApi(url).then((res) => {
      if (!actif) return
      setConsultations(Array.isArray(res.data) ? res.data : [])
      if (!res.ok) setErreur(res.data.error || 'Erreur de chargement')
    })
    return () => {
      actif = false
    }
  }, [filtrePatient, filtreDate, rafraichir])

  function reinitialiserForm() {
    setIdEnEdition(null)
    setIdPatient(filtrePatient || '')
    setMedecin('')
    setTelephone('')
    setPoids('')
    setTaille('')
    setDiagnostique('')
    setDateConsultation('')
  }

  function commencerEdition(c) {
    setIdEnEdition(c.no_Consultation)
    setIdPatient(String(c.Id_Patient || ''))
    setMedecin(c.Nom_Prenom_medecin || '')
    setTelephone(c.Telephone || '')
    setPoids(c.Poids ?? '')
    setTaille(c.Taille_cm ?? '')
    setDiagnostique(c.Diagnostique || '')
    setDateConsultation(formatDate(c.Date_Consultation))
    setMessage('')
    setErreur('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setErreur('')

    const payload = {
      Id_Patient: Number(Id_Patient),
      Nom_Prenom_medecin,
      Telephone,
      Poids: Poids !== '' ? Number(Poids) : null,
      Taille_cm: Taille_cm !== '' ? Number(Taille_cm) : null,
      Diagnostique,
      Date_Consultation: Date_Consultation || dateDuJour()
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
    chargerConsultations()
  }

  async function handleDelete(no) {
    if (!window.confirm('Supprimer cette consultation ?')) return
    setMessage('')
    setErreur('')

    const res = await appelerApi(`${API_URL}/${no}`, { method: 'DELETE' })
    const data = res.data

    if (!res.ok) {
      setErreur(
        res.status === 409
          ? 'Impossible de supprimer : cette consultation possède des prescriptions liées.'
          : res.data.error || 'Erreur lors de la suppression'
      )
      return
    }

    setMessage(data.message)
    chargerConsultations()
  }

  const peutVoirPrescriptions =
    utilisateur.role === 'Administrateur' || utilisateur.role === 'Medecin'

  return (
    <div className="page">
      <div className="header-bar">
        <h2>Gestion des Consultations</h2>
        <Link className="btn-secondary" to="/dashboard">
          ← Tableau de bord
        </Link>
      </div>

      {message && <p className="msg-ok">{message}</p>}
      {erreur && <p className="msg-err">{erreur}</p>}

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>
          {idEnEdition ? `Modifier consultation #${idEnEdition}` : 'Nouvelle consultation'}
        </h3>
        <div className="form-grid">
          <select
            value={Id_Patient}
            onChange={(e) => setIdPatient(e.target.value)}
            required
          >
            <option value="">-- Choisir un patient --</option>
            {patients.map((p) => (
              <option key={p.Id_Patient} value={p.Id_Patient}>
                #{p.Id_Patient} - {p.Nom} {p.Prenom}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Nom et prénom du médecin"
            value={Nom_Prenom_medecin}
            onChange={(e) => setMedecin(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Tél. médecin (max 15 car.)"
            maxLength={15}
            value={Telephone}
            onChange={(e) => setTelephone(e.target.value)}
            required
          />
          <input
            type="number"
            step="0.1"
            placeholder="Poids (kg)"
            value={Poids}
            onChange={(e) => setPoids(e.target.value)}
          />
          <input
            type="number"
            step="0.1"
            placeholder="Taille (cm)"
            value={Taille_cm}
            onChange={(e) => setTaille(e.target.value)}
          />
          <input
            type="date"
            value={Date_Consultation}
            onChange={(e) => setDateConsultation(e.target.value)}
          />
        </div>
        <textarea
          placeholder="Diagnostic"
          rows={3}
          value={Diagnostique}
          onChange={(e) => setDiagnostique(e.target.value)}
        />
        <div className="actions">
          <button type="submit">{idEnEdition ? 'Enregistrer' : 'Ajouter'}</button>
          {idEnEdition && (
            <button type="button" className="btn-secondary" onClick={reinitialiserForm}>
              Annuler
            </button>
          )}
        </div>
      </form>

      <div className="filter-bar">
        <label>Patient :</label>
        <select value={filtrePatient} onChange={(e) => setFiltrePatient(e.target.value)}>
          <option value="">Tous les patients</option>
          {patients.map((p) => (
            <option key={p.Id_Patient} value={p.Id_Patient}>
              {p.Nom} {p.Prenom}
            </option>
          ))}
        </select>
        <label>Date :</label>
        <input
          type="date"
          value={filtreDate}
          onChange={(e) => setFiltreDate(e.target.value)}
        />
        {(filtrePatient || filtreDate) && (
          <button
            className="btn-secondary"
            onClick={() => {
              setFiltrePatient('')
              setFiltreDate('')
            }}
          >
            Réinitialiser
          </button>
        )}
      </div>

      <table>
        <thead>
          <tr>
            <th>N°</th>
            <th>Patient</th>
            <th>Médecin</th>
            <th>Poids / Taille</th>
            <th>Diagnostic</th>
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {consultations.map((c) => (
            <tr key={c.no_Consultation}>
              <td>{c.no_Consultation}</td>
              <td>
                {c.Nom} {c.Prenom}
              </td>
              <td>{c.Nom_Prenom_medecin}</td>
              <td>
                {c.Poids ?? '-'} kg / {c.Taille_cm ?? '-'} cm
              </td>
              <td>{c.Diagnostique}</td>
              <td>{formatDate(c.Date_Consultation)}</td>
              <td className="actions">
                {peutVoirPrescriptions && (
                  <Link className="btn-link" to={`/prescriptions/${c.no_Consultation}`}>
                    Prescriptions
                  </Link>
                )}
                <button onClick={() => commencerEdition(c)}>Modifier</button>
                <button className="btn-danger" onClick={() => handleDelete(c.no_Consultation)}>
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

export default Consultations