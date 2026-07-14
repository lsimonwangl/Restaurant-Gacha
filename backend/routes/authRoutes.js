const express = require('express');
const router = express.Router();
const UserService = require('../services/userService');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

// ponytail: controller 層只是 try/catch 轉手；Express 5 會把 async 錯誤交給全域 error handler，routes 直呼 service

router.post('/register', async (req, res) => {
    res.status(201).json(await UserService.registerUser(req.body));
});

router.post('/login', async (req, res) => {
    res.json(await UserService.loginUser(req.body.email, req.body.password));
});

router.get('/me', protect, async (req, res) => {
    res.json(await UserService.getProfile(req.user.id));
});

router.put('/update-profile', protect, upload.single('avatar'), async (req, res) => {
    res.json(await UserService.updateProfile(req.user.id, req.body, req.file));
});

router.put('/change-password', protect, async (req, res) => {
    await UserService.changePassword(req.user.id, req.body.oldPassword, req.body.newPassword);
    res.json({ message: 'Password updated successfully' });
});

router.delete('/delete-account', protect, async (req, res) => {
    await UserService.deleteAccount(req.user.id, req.body.password);
    res.json({ message: 'Account deleted successfully' });
});

module.exports = router;
