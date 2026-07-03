const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const db = require('./config/db');
const { protect: authenticateToken } = require('./middleware/authMiddleware');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
// ponytail: 以環境變數限定 CORS origin，未設定時維持全開（開發環境）
app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN.split(',') } : {}));
app.use(express.json());
app.use(morgan('dev'));

// Routes
const dishRoutes = require('./routes/dishRoutes');
const gachaRoutes = require('./routes/gachaRoutes');
const groupRoutes = require('./routes/groupRoutes');
const authRoutes = require('./routes/authRoutes');
const statsRoutes = require('./routes/statsRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/dishes', dishRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/gacha', gachaRoutes);
app.use('/api/stats', statsRoutes);

// Test Route
app.get('/', (req, res) => {
    res.send('Restaurant Gacha API is running...');
});

// Test DB Connection
app.get('/api/test-db', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT 1 + 1 AS solution');
        res.json({ message: 'Database connected successfully', result: rows[0].solution });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Database connection failed', error: error.message });
    }
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Global Error Handler:', err);
    res.status(500).json({ message: 'Server Error' });
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

module.exports = app;
