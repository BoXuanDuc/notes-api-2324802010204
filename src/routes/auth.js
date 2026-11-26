const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

// Chi chap nhan email va password la chuoi
function readCredentials(body) {
  const { email, password } = body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string') {
    return null;
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
    return null;
  }

  if (password.length < 8) {
    return null;
  }

  return {
    email: normalizedEmail,
    password
  };
}

// Dang ky
router.post('/register', async (req, res) => {
  try {
    const cred = readCredentials(req.body);

    if (!cred) {
      return res.status(400).json({
        error: 'Can email hop le va mat khau tu 8 ky tu'
      });
    }

    const { username } = req.body ?? {};

    if (typeof username !== 'string' || username.trim().length < 3) {
      return res.status(400).json({
        error: 'Username phai co it nhat 3 ky tu'
      });
    }

    const existingUser = await User.findOne({
      email: cred.email
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'Email da duoc dang ky'
      });
    }

    const passwordHash = await bcrypt.hash(cred.password, 10);

    const user = await User.create({
      username: username.trim(),
      email: cred.email,
      password: passwordHash
    });

    return res.status(201).json({
      message: 'Dang ky thanh cong',
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        error: 'Username hoac email da ton tai'
      });
    }

    console.error(err);

    return res.status(500).json({
      error: 'Loi server khi dang ky'
    });
  }
});

// Dang nhap
router.post('/login', async (req, res) => {
  try {
    const cred = readCredentials(req.body);

    if (!cred) {
      return res.status(400).json({
        error: 'Email hoac password khong hop le'
      });
    }

    const user = await User.findOne({
      email: cred.email
    });

    // Khong tiet lo email co ton tai hay khong
    if (!user) {
      return res.status(401).json({
        error: 'Sai email hoac mat khau'
      });
    }

    const passwordMatched = await bcrypt.compare(
      cred.password,
      user.password
    );

    if (!passwordMatched) {
      return res.status(401).json({
        error: 'Sai email hoac mat khau'
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET chua duoc cau hinh');

      return res.status(500).json({
        error: 'Server chua cau hinh JWT'
      });
    }

    const token = jwt.sign(
      {
        sub: user._id.toString(),
        email: user.email
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '1h'
      }
    );

    return res.json({
      message: 'Dang nhap thanh cong',
      token,
      expiresIn: 3600,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: 'Loi server khi dang nhap'
    });
  }
});

module.exports = router;