const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const User = require('./models/User');

const ADMIN_EMAIL = 'admin@farmlink.co.ke';
const ADMIN_PASSWORD = process.env.ADMIN_SEED_PASSWORD || '12345678';
const ADMIN_PHONE = process.env.ADMIN_SEED_PHONE || '+254700000000';
const ADMIN_NAME = process.env.ADMIN_SEED_NAME || 'FarmLink System Admin';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/farmlink';

async function seedAdmin() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for admin seeding.');

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, salt);

    const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });

    if (existingAdmin) {
      existingAdmin.role = 'ADMIN';
      existingAdmin.passwordHash = passwordHash;
      existingAdmin.fullName = ADMIN_NAME;
      existingAdmin.phoneNumber = existingAdmin.phoneNumber || ADMIN_PHONE;
      await existingAdmin.save();
      console.log(`Updated existing user ${ADMIN_EMAIL} with role ADMIN.`);
    } else {
      await User.create({
        fullName: ADMIN_NAME,
        phoneNumber: ADMIN_PHONE,
        email: ADMIN_EMAIL,
        passwordHash,
        role: 'ADMIN',
      });
      console.log(`Created admin user ${ADMIN_EMAIL} with role ADMIN.`);
    }
  } catch (error) {
    console.error('Error seeding admin user:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();