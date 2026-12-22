import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['farmer', 'agronomist', 'admin'], default: 'farmer' },
    languagePreference: { type: String, enum: ['en', 'hi'], default: 'en' },
    preferences: {
      unitSystem: { type: String, default: 'metric' },
      notificationsEnabled: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
