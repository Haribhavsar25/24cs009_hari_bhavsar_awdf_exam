const mongoose = require('mongoose');

const hubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hub name is required'],
      trim: true,
      unique: true,
      minlength: [2, 'Hub name must be at least 2 characters'],
      maxlength: [100, 'Hub name cannot exceed 100 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      minlength: [2, 'City must be at least 2 characters'],
      maxlength: [80, 'City cannot exceed 80 characters'],
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      trim: true,
      match: [/^\d{6}$/, 'Pincode must be a valid 6-digit number'],
    },
    isOperational: {
      type: Boolean,
      default: true,
    },
  },
  { 
    timestamps: true,
    collection: 'hubs',
  }
);

module.exports = mongoose.model('Hub', hubSchema);
