const express = require('express');
const router = express.Router();
const { loginLimiter } = require('../config/env');
const { login } = require('../controllers/auth.controller');

router.post('/auth/login', loginLimiter, login);

module.exports = router;