const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: { 
      type: String, 
      required: true, 
      trim: true 
    },
    phoneNumber: { 
      type: String, 
      required: true, 
      unique: true, 
      trim: true 
    },
    email: { 
      type: String, 
      required: true, 
      unique: true, 
      lowercase: true, 
      trim: true 
    },
    passwordHash: { 
      type: String, 
      required: true 
    },
    role: { 
      type: String, 
      enum: ['FARMER', 'BUYER', 'ADMIN'], 
      default: 'FARMER' 
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);