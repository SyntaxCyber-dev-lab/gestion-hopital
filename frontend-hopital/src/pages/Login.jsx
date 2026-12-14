import {useState} from 'react'
import {useNavigate} from 'react-router-dom'

function Login({onLogin}){
const [nomUtilisateur, setnomUtilisateur] = useState('');
const [motPasse, setmotPasse] = useState('');
const [erreur, seterreur] = useState('');
const [utilisateurConnecte, setutilisateurConnecte] = useState(null);
const navigate = useNavigate();

async function handelsubmit(e){
    e.preventDefault()
    const res = await fetch('http://localhost:3000/api/utilisateurs/login', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({ nomUtilisateur, motPasse })
})

    const data = await res.json()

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
    <div>
        <h2>Connexion</h2>
        <form onSubmit={handelsubmit}>
           {erreur && <p style={{ color: 'red' }}>{erreur}</p>}
{utilisateurConnecte && (
  <p style={{ color: 'green' }}>
    Connecté : {utilisateurConnecte.nomUtilisateur} ({utilisateurConnecte.role})
  </p>
)}
            <div>
                <label>Nom d'utilisateur:</label>
                <input
                    type="text"
                    value={nomUtilisateur}
                    onChange={(e) => setnomUtilisateur(e.target.value)}
                />
            </div>
            <div>
                <label>Mot de passe:</label>
                <input
                    type="password"
                    value={motPasse}
                    onChange={(e) => setmotPasse(e.target.value)}
                />
            </div>
            <button type="submit">Se connecter</button>
        </form>
    </div>
)
}

export default Login