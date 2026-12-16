const express = require('express');
const router = express.Router();
const { verifyAdmin } = require('../middlewares/auth.middleware');
const { getPublicSettings, updateSettings } = require('../controllers/settings.controller');

router.get('/settings', getPublicSettings);
router.put('/settings', verifyAdmin, updateSettings);

module.exports = router;
