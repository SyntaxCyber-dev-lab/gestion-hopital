import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'

import { API_BASE, appelerApi } from '../config'

const API_URL = `${API_BASE}/prescriptions`

function Prescriptions() {
  // Lit :noConsultation depuis l'URL /prescriptions/:noConsultation
  const { noConsultation } = useParams()

  const [prescriptions, setPrescriptions] = useState([])
  const [consultations, setConsultations] = useState([])
  const [filtreConsultation, setFiltreConsultation] = useState(noConsultation || '')

  const [no_consultation, setNoConsultation] = useState(noConsultation || '')
  const [prescription, setPrescription] = useState('')
  const [anciennePrescription, setAnciennePrescription] = useState(null)

  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    appelerApi(`${API_BASE}/consultations`).then((res) =>
      setConsultations(Array.isArray(res.data) ? res.data : [])
    )
  }, [])

  // Augmenter ce compteur relance le chargement de la liste
  const [rafraichir, setRafraichir] = useState(0)
  const chargerPrescriptions = () => setRafraichir((n) => n + 1)

  useEffect(() => {
    let actif = true // évite de mettre à jour une page déjà quittée
    const url = filtreConsultation
      ? `${API_URL}?no_consultation=${encodeURIComponent(filtreConsultation)}`
      : API_URL
    appelerApi(url).then((res) => {
      if (!actif) return
      setPrescriptions(Array.isArray(res.data) ? res.data : [])
      if (!res.ok) setErreur(res.data.error || 'Erreur de chargement')
    })
    return () => {
      actif = false
    }
  }, [filtreConsultation, rafraichir])

  function reinitialiserForm() {
    setAnciennePrescription(null)
    setPrescription('')
    setNoConsultation(filtreConsultation || '')
  }

  function commencerEdition(pr) {
    setNoConsultation(String(pr.no_consultation))
    setAnciennePrescription(pr.prescription)
    setPrescription(pr.prescription)
    setMessage('')
    setErreur('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setErreur('')

    const isEdit = anciennePrescription !== null
    const body = isEdit
      ? {
          no_consultation: Number(no_consultation),
          ancienne_prescription: anciennePrescription,
          prescription
        }
      : {
          no_consultation: Number(no_consultation),
          prescription
        }

    const res = await appelerApi(API_URL, {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
    const data = res.data

    if (!res.ok) {
      setErreur(data.error || 'Erreur lors de la sauvegarde')
      return
    }

    setMessage(data.message)
    reinitialiserForm()
    chargerPrescriptions()
  }

  async function handleDelete(pr) {
    if (!window.confirm('Supprimer cette prescription ?')) return
    setMessage('')
    setErreur('')

    // Particularité de cette API : DELETE prend un corps JSON !
    const res = await appelerApi(API_URL, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        no_consultation: Number(pr.no_consultation),
        prescription: pr.prescription
      })
    })
    const data = res.data

    if (!res.ok) {
      setErreur(data.error || 'Erreur lors de la suppression')
      return
    }

    setMessage(data.message)
    chargerPrescriptions()
  }

  return (
    <div className="page">
      <div className="header-bar">
        <h2>Gestion des Prescriptions</h2>
        <div className="actions">
          <Link className="btn-secondary" to="/consultations">
            ← Consultations
          </Link>
          <Link className="btn-secondary" to="/dashboard">
            Tableau de bord
          </Link>
        </div>
      </div>

      {message && <p className="msg-ok">{message}</p>}
      {erreur && <p className="msg-err">{erreur}</p>}

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>{anciennePrescription !== null ? 'Modifier la prescription' : 'Nouvelle prescription'}</h3>
        <div className="form-grid">
          <select
            value={no_consultation}
            onChange={(e) => setNoConsultation(e.target.value)}
            disabled={anciennePrescription !== null}
            required
          >
            <option value="">-- Choisir une consultation --</option>
            {consultations.map((c) => (
              <option key={c.no_Consultation} value={c.no_Consultation}>
                Consultation #{c.no_Consultation} - {c.Nom} {c.Prenom} ({c.Nom_Prenom_medecin})
              </option>
            ))}
          </select>
        </div>
        <textarea
          placeholder="Ordonnance (max 250 caractères)"
          maxLength={250}
          rows={3}
          value={prescription}
          onChange={(e) => setPrescription(e.target.value)}
          required
        />
        <div className="actions">
          <button type="submit">
            {anciennePrescription !== null ? 'Enregistrer' : 'Ajouter'}
          </button>
          {anciennePrescription !== null && (
            <button type="button" className="btn-secondary" onClick={reinitialiserForm}>
              Annuler
            </button>
          )}
        </div>
      </form>

      <div className="filter-bar">
        <label>Filtrer par consultation :</label>
        <select
          value={filtreConsultation}
          onChange={(e) => setFiltreConsultation(e.target.value)}
        >
          <option value="">Toutes</option>
          {consultations.map((c) => (
            <option key={c.no_Consultation} value={c.no_Consultation}>
              #{c.no_Consultation} - {c.Nom} {c.Prenom}
            </option>
          ))}
        </select>
      </div>

      <table>
        <thead>
          <tr>
            <th>Consultation</th>
            <th>Patient</th>
            <th>Médecin</th>
            <th>Prescription</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {prescriptions.map((pr, index) => (
            <tr key={`${pr.no_consultation}-${index}`}>
              <td>#{pr.no_consultation}</td>
              <td>
                {pr.Nom} {pr.Prenom}
              </td>
              <td>{pr.Nom_Prenom_medecin}</td>
              <td>{pr.prescription}</td>
              <td className="actions">
                <button onClick={() => commencerEdition(pr)}>Modifier</button>
                <button className="btn-danger" onClick={() => handleDelete(pr)}>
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

export default Prescriptions