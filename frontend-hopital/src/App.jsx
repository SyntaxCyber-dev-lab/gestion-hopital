import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './App.css'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Patients from './pages/Patients'
import Consultations from './pages/Consultations'
import Prescriptions from './pages/Prescriptions'
import Utilisateurs from './pages/Utilisateurs'

function App() {
  const [utilisateur, setUtilisateur] = useState(() => {
    const sauvegarde = localStorage.getItem('utilisateur')
    return sauvegarde ? JSON.parse(sauvegarde) : null
  })

  function handleLogin(user) {
    setUtilisateur(user)
    localStorage.setItem('utilisateur', JSON.stringify(user))
  }

  function handleLogout() {
    setUtilisateur(null)
    localStorage.removeItem('utilisateur')
  }

  return (
    <BrowserRouter>
      <div className="App">
        <header className="app-brand">
          <img
            src="/logo-hopital.svg"
            alt="Logo Gestion Hôpital"
            className="app-logo"
          />
          <h1 className="app-title">Gestion Hôpital</h1>
        </header>
        <Routes>
          <Route path="/login" element={<Login onLogin={handleLogin} />} />

          <Route
            path="/dashboard"
            element={
              utilisateur ? (
                <Dashboard utilisateur={utilisateur} onLogout={handleLogout} />
              ) : (
                <Navigate to="/login" />
              )
            }
          />

          <Route
            path="/patients"
            element={
              utilisateur ? (
                <Patients utilisateur={utilisateur} />
              ) : (
                <Navigate to="/login" />
              )
            }
          />

          <Route
            path="/consultations"
            element={
              utilisateur ? (
                <Consultations utilisateur={utilisateur} />
              ) : (
                <Navigate to="/login" />
              )
            }
          />

          <Route
            path="/prescriptions"
            element={
              utilisateur &&
              (utilisateur.role === 'Administrateur' ||
                utilisateur.role === 'Medecin') ? (
                <Prescriptions />
              ) : (
                <Navigate to={utilisateur ? '/dashboard' : '/login'} />
              )
            }
          />

          <Route
            path="/prescriptions/:noConsultation"
            element={
              utilisateur &&
              (utilisateur.role === 'Administrateur' ||
                utilisateur.role === 'Medecin') ? (
                <Prescriptions />
              ) : (
                <Navigate to={utilisateur ? '/dashboard' : '/login'} />
              )
            }
          />

          <Route
            path="/utilisateurs"
            element={
              utilisateur && utilisateur.role === 'Administrateur' ? (
                <Utilisateurs />
              ) : (
                <Navigate to={utilisateur ? '/dashboard' : '/login'} />
              )
            }
          />

          <Route
            path="*"
            element={<Navigate to={utilisateur ? '/dashboard' : '/login'} />}
          />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App