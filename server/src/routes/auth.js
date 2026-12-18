const express = require('express');
const { login, verify2FA, resend2FA, logout, me, refresh, forgotPassword, resetPassword, changePassword, registerAdmin } = require('../controllers/auth');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/login', login);
router.post('/verify-2fa', verify2FA);
router.post('/resend-2fa', resend2FA);
router.post('/register-admin', registerAdmin);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, me);
router.post('/refresh', refresh);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/change-password', authenticate, changePassword);

module.exports = router;
