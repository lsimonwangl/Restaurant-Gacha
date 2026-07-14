const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');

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

// Global Error Handler：service 拋出的 { statusCode, message } 由此統一回應
app.use((err, req, res, next) => {
    if (!err.statusCode) console.error('Global Error Handler:', err);
    res.status(err.statusCode || 500).json({ message: err.message || 'Server Error' });
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

module.exports = app;
