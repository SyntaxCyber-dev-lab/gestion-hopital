const express = require('express')
const cors = require('cors')

const app = express()

app.use(cors())
app.use(express.json())

app.use('/api/utilisateurs', require('./routes/utilisateur'))
app.use('/api/patients', require('./routes/patient'))
app.use('/api/consultations', require('./routes/consultation'))
app.use('/api/prescriptions', require('./routes/prescription'))

app.listen(3000, () => console.log('🏥 Server Start on http://localhost:3000'))
