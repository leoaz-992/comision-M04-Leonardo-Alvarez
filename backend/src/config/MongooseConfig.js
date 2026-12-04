const mongoose = require('mongoose');

const MONGO_DB_URI = process.env.MONGO_DB_URI;

const conectarMongo = async () => {
    try {
        console.log('Conectando...');
        await mongoose.connect(MONGO_DB_URI);
        console.log('Éxito')
    } catch (error) {
        console.error('Error al conectar a MongoDB:', error.message);
    }
}

module.exports = conectarMongo;
