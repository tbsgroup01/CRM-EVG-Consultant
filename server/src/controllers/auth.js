const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User, Role, ActivityLog } = require('../models');
const { getRealIp } = require('../utils/ipHelper');
const { sendSystemEmail, isSmtpConfigured } = require('../services/notificationService');

const generateAccessToken = (user) => {
  return jwt.sign({ id: user.id, email: user.email }, env.JWT_SECRET, { expiresIn: '15m' });
};

const generateRefreshToken = (user) => {
  return jwt.sign({ id: user.id }, env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
};

const hashOtp = (otp) => {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
};

const issueAdmin2FA = async (user) => {
  const otp = crypto.randomInt(100000, 1000000).toString();
  const twoFactorToken = jwt.sign(
    { id: user.id, otpHash: hashOtp(otp), purpose: 'admin_2fa' },
    env.JWT_SECRET,
    { expiresIn: '10m' }
  );

  await sendSystemEmail({
    to: user.email,
    subject: '[EVG CRM] Admin Login Verification Code (2FA)',
    text: `Hi ${user.name},\n\nYour EVG CRM Admin login verification code is: ${otp}\n\nThis code is valid for 10 minutes. Do not share it with anyone.\n\nIf you did not attempt to sign in, please change your password immediately.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff; margin: 0 auto;">
        <h2 style="color: #0f172a; margin-top: 0; font-size: 20px; border-bottom: 2px solid #2563eb; padding-bottom: 10px;">
          Admin Login Verification (2FA)
        </h2>
        <p style="color: #334155; font-size: 15px; line-height: 1.6;">Hi <strong>${user.name}</strong>,</p>
        <p style="color: #334155; font-size: 14px; line-height: 1.6;">
          Use the following 6-digit verification code to complete your Admin sign-in (valid for 10 minutes):
        </p>
        <div style="margin: 24px 0; text-align: center;">
          <span style="display: inline-block; background-color: #f1f5f9; color: #0f172a; font-size: 28px; font-weight: 800; letter-spacing: 8px; padding: 14px 28px; border-radius: 10px; border: 1px solid #cbd5e1;">
            ${otp}
          </span>
        </div>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">If you did not try to log in, please secure your account immediately.</p>
      </div>
    `
  });

  return twoFactorToken;
};

const completeLoginResponse = async (user, req, res, descriptionSuffix = '') => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.last_login = new Date();
  await user.save();

  const clientIp = getRealIp(req);
  await ActivityLog.create({
    user_id: user.id,
    entity_type: 'User',
    entity_id: user.id,
    action: 'LOGIN',
    description: `User logged in from IP ${clientIp}${descriptionSuffix}`,
    ip_address: clientIp
  });

  const cookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  };

  res.cookie('refresh_token', refreshToken, cookieOptions);
  res.cookie('access_token', accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });

  return res.status(200).json({
    success: true,
    data: {
      token: accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role.name,
        profile_image: user.profile_image
      }
    }
  });
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({
      where: { email },
      include: [{ model: Role, as: 'role' }]
    });

    if (!user || user.status !== 'ACTIVE') {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (user.role?.name === 'ADMIN') {
      const smtpReady = await isSmtpConfigured();
      if (smtpReady) {
        try {
          const twoFactorToken = await issueAdmin2FA(user);
          return res.status(200).json({
            success: true,
            requires2FA: true,
            twoFactorToken,
            email: user.email,
            message: 'A 6-digit verification code has been sent to your email.'
          });
        } catch (mailError) {
          return res.status(400).json({
            success: false,
            message: mailError.message || 'Failed to send 2FA code. Please check Admin SMTP settings.'
          });
        }
      }
    }

    return await completeLoginResponse(user, req, res);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error during login', errors: [error.message] });
  }
};

const verify2FA = async (req, res) => {
  try {
    const { twoFactorToken, otp } = req.body;
    if (!twoFactorToken || !otp) {
      return res.status(400).json({ success: false, message: 'Verification token and OTP code are required' });
    }

    let decoded;
    try {
      decoded = jwt.verify(twoFactorToken, env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ success: false, message: '2FA session expired. Please sign in again.' });
    }

    if (decoded.purpose !== 'admin_2fa' || hashOtp(otp) !== decoded.otpHash) {
      return res.status(401).json({ success: false, message: 'Invalid verification code' });
    }

    const user = await User.findByPk(decoded.id, {
      include: [{ model: Role, as: 'role' }]
    });

    if (!user || user.status !== 'ACTIVE' || user.role?.name !== 'ADMIN') {
      return res.status(401).json({ success: false, message: 'Unauthorized admin account' });
    }

    return await completeLoginResponse(user, req, res, ' (2FA verified)');
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error during 2FA verification', errors: [error.message] });
  }
};

const resend2FA = async (req, res) => {
  try {
    const { twoFactorToken } = req.body;
    if (!twoFactorToken) {
      return res.status(400).json({ success: false, message: '2FA session token is required' });
    }

    let decoded;
    try {
      decoded = jwt.verify(twoFactorToken, env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ success: false, message: '2FA session expired. Please sign in again.' });
    }

    if (decoded.purpose !== 'admin_2fa') {
      return res.status(400).json({ success: false, message: 'Invalid 2FA session' });
    }

    const user = await User.findByPk(decoded.id, {
      include: [{ model: Role, as: 'role' }]
    });

    if (!user || user.status !== 'ACTIVE' || user.role?.name !== 'ADMIN') {
      return res.status(401).json({ success: false, message: 'Unauthorized admin account' });
    }

    const newTwoFactorToken = await issueAdmin2FA(user);
    return res.status(200).json({
      success: true,
      twoFactorToken: newTwoFactorToken,
      message: 'A new 6-digit verification code has been sent to your email.'
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to resend verification code' });
  }
};

const logout = async (req, res) => {
  try {
    if (req.user) {
      await ActivityLog.create({
        user_id: req.user.id,
        entity_type: 'User',
        entity_id: req.user.id,
        action: 'LOGOUT',
        description: `User logged out`,
        ip_address: getRealIp(req)
      });
    }

    const clearOptions = {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax'
    };
    res.clearCookie('refresh_token', clearOptions);
    res.clearCookie('access_token', clearOptions);
    return res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error during logout', errors: [error.message] });
  }
};

const me = async (req, res) => {
  try {
    const user = req.user;
    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role.name,
          profile_image: user.profile_image
        }
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error fetching user details', errors: [error.message] });
  }
};

const refresh = async (req, res) => {
  try {
    let token = null;

    if (req.headers.cookie) {
      const match = req.headers.cookie.match(/(^|;)\s*refresh_token\s*=\s*([^;]+)/);
      token = match ? decodeURIComponent(match[2]) : null;
    }

    if (!token && req.body.refresh_token) {
      token = req.body.refresh_token;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Refresh token required' });
    }

    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
    const user = await User.findByPk(decoded.id, {
      include: [{ model: Role, as: 'role' }]
    });

    if (!user || user.status !== 'ACTIVE') {
      return res.status(401).json({ success: false, message: 'User inactive or not found' });
    }

    const newAccessToken = generateAccessToken(user);
    res.cookie('access_token', newAccessToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 15 * 60 * 1000
    });

    return res.status(200).json({
      success: true,
      data: {
        token: newAccessToken
      }
    });
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired refresh token', errors: [error.message] });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const user = await User.findOne({ where: { email: email.trim() } });
    if (!user || user.status !== 'ACTIVE') {
      return res.status(404).json({ success: false, message: 'No active account found with this email' });
    }

    const resetToken = jwt.sign(
      { id: user.id, email: user.email, purpose: 'password_reset' },
      env.JWT_SECRET,
      { expiresIn: '30m' }
    );

    const clientOrigin = req.headers.origin || process.env.CLIENT_URL || 'https://crm.evgconsultant.com';
    const resetUrl = `${clientOrigin.replace(/\/$/, '')}/login?reset_token=${encodeURIComponent(resetToken)}`;

    try {
      await sendSystemEmail({
        to: user.email,
        subject: '[EVG CRM] Password Reset Request',
        text: `Hi ${user.name},\n\nWe received a request to reset your EVG CRM password.\n\nOpen this link to set a new password (valid for 30 minutes):\n${resetUrl}\n\nOr paste this reset token in the Reset Password screen:\n${resetToken}\n\nIf you did not request this, you can safely ignore this email.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff; margin: 0 auto;">
            <h2 style="color: #0f172a; margin-top: 0; font-size: 20px; border-bottom: 2px solid #2563eb; padding-bottom: 10px;">
              Password Reset Request
            </h2>
            <p style="color: #334155; font-size: 15px; line-height: 1.6;">Hi <strong>${user.name}</strong>,</p>
            <p style="color: #334155; font-size: 14px; line-height: 1.6;">
              We received a request to reset your EVG CRM account password. Click the button below to set a new password (valid for 30 minutes):
            </p>
            <div style="margin: 24px 0; text-align: center;">
              <a href="${resetUrl}" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; font-weight: 600; padding: 12px 24px; border-radius: 8px; font-size: 14px;">
                Reset Password
              </a>
            </div>
            <p style="color: #64748b; font-size: 12px; line-height: 1.5; word-break: break-all;">
              If the button does not work, copy and paste this link into your browser:<br />
              <a href="${resetUrl}" style="color: #2563eb;">${resetUrl}</a>
            </p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <p style="color: #94a3b8; font-size: 12px; margin: 0;">If you did not request a password reset, please ignore this email.</p>
          </div>
        `
      });
    } catch (mailError) {
      return res.status(400).json({
        success: false,
        message: mailError.message || 'Failed to send reset email. Please check Admin SMTP settings.'
      });
    }

    await ActivityLog.create({
      user_id: user.id,
      entity_type: 'User',
      entity_id: user.id,
      action: 'FORGOT_PASSWORD',
      description: 'Password reset email sent via Admin SMTP',
      ip_address: getRealIp(req)
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset link has been sent to your email.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error', errors: [error.message] });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({ success: false, message: 'Token and new password are required' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch (err) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset link' });
    }

    if (decoded.purpose !== 'password_reset') {
      return res.status(400).json({ success: false, message: 'Invalid reset token' });
    }

    const user = await User.findByPk(decoded.id);
    if (!user || user.status !== 'ACTIVE') {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    user.password_hash = passwordHash;
    await user.save();

    await ActivityLog.create({
      user_id: user.id,
      entity_type: 'User',
      entity_id: user.id,
      action: 'RESET_PASSWORD',
      description: 'Password reset successfully executed',
      ip_address: getRealIp(req)
    });

    return res.status(200).json({ success: true, message: 'Password reset completed successfully. You can now sign in.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error', errors: [error.message] });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current password and new password are required' });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password_hash = await bcrypt.hash(newPassword, 10);
    await user.save();

    await ActivityLog.create({
      user_id: user.id,
      entity_type: 'User',
      entity_id: user.id,
      action: 'CHANGE_PASSWORD',
      description: 'Admin changed account password from Settings',
      ip_address: getRealIp(req)
    });

    return res.status(200).json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error', errors: [error.message] });
  }
};

const registerAdmin = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    let [adminRole] = await Role.findOrCreate({
      where: { name: 'ADMIN' },
      defaults: { description: 'Administrator', status: true }
    });

    await Role.findOrCreate({ where: { name: 'LEAD_MANAGER' }, defaults: { description: 'Lead Manager', status: true } });
    await Role.findOrCreate({ where: { name: 'COUNSELOR' }, defaults: { description: 'Counselor', status: true } });
    await Role.findOrCreate({ where: { name: 'CASE_MANAGER' }, defaults: { description: 'Case Manager', status: true } });

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Admin email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      phone,
      password_hash: passwordHash,
      role_id: adminRole.id,
      status: 'ACTIVE'
    });

    return res.status(201).json({
      success: true,
      message: 'Superadmin registered successfully',
      data: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Registration failed', errors: [error.message] });
  }
};

module.exports = { login, verify2FA, resend2FA, logout, me, refresh, forgotPassword, resetPassword, changePassword, registerAdmin };

