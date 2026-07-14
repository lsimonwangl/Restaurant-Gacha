const express = require('express');
const router = express.Router();
const GachaService = require('../services/gachaService');
const { protect } = require('../middleware/authMiddleware');

router.post('/draw', protect, async (req, res) => {
    res.json(await GachaService.drawDish(req.user.id, req.body.groupId));
});

router.get('/history', protect, async (req, res) => {
    res.json(await GachaService.getHistory(req.user.id));
});

router.get('/stats', protect, async (req, res) => {
    res.json(await GachaService.getStats(req.user.id, req.query.groupId));
});

module.exports = router;
