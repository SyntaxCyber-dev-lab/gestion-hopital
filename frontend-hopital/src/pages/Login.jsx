import {useState} from 'react'
import {useNavigate} from 'react-router-dom'
import { API_BASE, appelerApi } from '../config'

function Login({onLogin}){
const [nomUtilisateur, setnomUtilisateur] = useState('');
const [motPasse, setmotPasse] = useState('');
const [erreur, seterreur] = useState('');
const [utilisateurConnecte, setutilisateurConnecte] = useState(null);
const navigate = useNavigate();

async function handleSubmit(e){
    e.preventDefault()
    const res = await appelerApi(`${API_BASE}/utilisateurs/login`, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({ nomUtilisateur, motPasse })
})

    const data = res.data

    if (!res.ok){
        seterreur(data.error)
        setutilisateurConnecte(null)
    }else{
        seterreur('')
        setutilisateurConnecte(data.utilisateur)
        onLogin(data.utilisateur)
        navigate('/dashboard')
    }
}

return(
    <div className="login-card">
        <h2>Connexion</h2>
        <p className="login-subtitle">Accédez à votre espace médical sécurisé</p>
        <form onSubmit={handleSubmit} className="login-form">
           {erreur && <p className="msg-err">{erreur}</p>}
{utilisateurConnecte && (
  <p className="msg-ok">
    Connecté : {utilisateurConnecte.nomUtilisateur} ({utilisateurConnecte.role})
  </p>
)}
            <div className="form-group">
                <label>Nom d'utilisateur</label>
                <input
                    type="text"
                    placeholder="Ex. admin, med, secretaire"
                    value={nomUtilisateur}
                    onChange={(e) => setnomUtilisateur(e.target.value)}
                />
            </div>
            <div className="form-group">
                <label>Mot de passe</label>
                <input
                    type="password"
                    placeholder="••••••••"
                    value={motPasse}
                    onChange={(e) => setmotPasse(e.target.value)}
                />
            </div>
            <button type="submit" className="btn-full">Se connecter</button>
        </form>
    </div>
)
}

export default Login