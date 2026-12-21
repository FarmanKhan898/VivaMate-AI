import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    university: { type: String, trim: true, maxlength: 160, default: '' },
    program: { type: String, trim: true, maxlength: 160, default: '' },
    semester: { type: String, trim: true, maxlength: 40, default: '' },
    password: {
      type: String,
      required: true,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_document, result) {
        result.id = result._id.toString();
        delete result._id;
        delete result.password;
        return result;
      },
    },
  }
);

export default mongoose.models.User || mongoose.model('User', userSchema);
