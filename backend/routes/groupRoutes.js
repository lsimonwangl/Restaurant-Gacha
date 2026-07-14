const express = require('express');
const router = express.Router();
const GroupService = require('../services/groupService');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, async (req, res) => {
    res.json(await GroupService.getUserGroups(req.user.id, req.query.type));
});

router.post('/', protect, async (req, res) => {
    res.status(201).json(await GroupService.createGroup(req.body, req.user.id));
});

// 明確路徑必須排在 /:id 之前
router.get('/explore', protect, async (req, res) => {
    res.json(await GroupService.getExploreGroups(req.user.id));
});

router.post('/add-dish', protect, async (req, res) => {
    await GroupService.addDishToGroup(req.body.groupId, req.body.dishId, req.user.id);
    res.json({ message: 'Dish added to group' });
});

router.post('/remove-dish', protect, async (req, res) => {
    await GroupService.removeDishFromGroup(req.body.groupId, req.body.dishId, req.user.id);
    res.json({ message: 'Dish removed from group' });
});

router.put('/:id', protect, async (req, res) => {
    res.json(await GroupService.updateGroup(req.params.id, req.body, req.user.id));
});

router.delete('/:id', protect, async (req, res) => {
    res.json(await GroupService.deleteGroup(req.params.id, req.user.id));
});

router.post('/:id/save', protect, async (req, res) => {
    await GroupService.saveGroup(req.user.id, req.params.id);
    res.json({ message: 'Group saved' });
});

router.delete('/:id/save', protect, async (req, res) => {
    await GroupService.unsaveGroup(req.user.id, req.params.id);
    res.json({ message: 'Group unsaved' });
});

router.get('/:id/dishes', protect, async (req, res) => {
    res.json(await GroupService.getGroupDishes(req.params.id));
});

module.exports = router;
