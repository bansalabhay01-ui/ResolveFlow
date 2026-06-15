const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Routes mapped to controllers
router.post('/register', registerUser);
router.post('/login', loginUser);

// GET /api/auth/me is protected. Users must send a valid JWT to access it.
router.get('/me', protect, getMe);

module.exports = router;
