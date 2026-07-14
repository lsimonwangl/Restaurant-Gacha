const express = require('express');
const router = express.Router();
const DishService = require('../services/dishService');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');
const { validateRequest, dishValidationRules } = require('../middleware/validationMiddleware');

router.get('/', protect, async (req, res) => {
    res.json(await DishService.getAllDishes(req.user.id));
});

router.post('/', protect, upload.single('image'), dishValidationRules, validateRequest, async (req, res) => {
    res.status(201).json(await DishService.createDish(req.user.id, req.body, req.file));
});

// /import 必須排在 /:id 之前，否則 "import" 會被當成 :id 參數
router.post('/import', protect, async (req, res) => {
    if (!req.body.groupId) return res.status(400).json({ message: 'Group ID is required' });
    res.status(201).json(await DishService.importDishesFromGroup(req.user.id, req.body.groupId));
});

router.post('/import/:dishId', protect, async (req, res) => {
    res.status(201).json(await DishService.importDish(req.user.id, req.params.dishId));
});

router.get('/:id', protect, async (req, res) => {
    res.json(await DishService.getDishById(req.params.id));
});

router.put('/:id', protect, upload.single('image'), dishValidationRules, validateRequest, async (req, res) => {
    res.json(await DishService.updateDish(req.params.id, req.user.id, req.body, req.file));
});

router.delete('/:id', protect, async (req, res) => {
    res.json(await DishService.deleteDish(req.params.id, req.user.id));
});

module.exports = router;
