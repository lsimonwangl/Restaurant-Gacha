const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 回應維持 { success, count } 形狀，錯誤不走全域 handler（前端靠 success 判斷）

router.get('/daily', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT SUM(visits) as total FROM daily_stats');
        res.json({ success: true, count: (rows.length > 0 ? rows[0].total : 0) || 0 });
    } catch (error) {
        console.error('Error fetching total visits:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch stats' });
    }
});

router.post('/visit', async (req, res) => {
    try {
        await db.query(`
            INSERT INTO daily_stats (date, visits)
            VALUES (CURDATE(), 1)
            ON DUPLICATE KEY UPDATE visits = visits + 1
        `);
        const [rows] = await db.query('SELECT SUM(visits) as total FROM daily_stats');
        res.json({ success: true, count: rows.length > 0 ? rows[0].total : 1 });
    } catch (error) {
        console.error('Error incrementing visits:', error);
        res.status(500).json({ success: false, message: 'Failed to record visit' });
    }
});

module.exports = router;
