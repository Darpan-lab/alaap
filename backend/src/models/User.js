import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    minlength: 3,
    maxlength: 30
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  isAdmin: {
    type: Boolean,
    default: false
  },
  role: {
    type: String,
    enum: ['Regular', 'Root'],
    default: 'Regular'
  },
  profilePic: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['online', 'offline'],
    default: 'offline'
  },
  blockedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  jellyfinEnabled: {
    type: Boolean,
    default: true
  },
  externalVideosEnabled: {
    type: Boolean,
    default: true
  },
  externalVideosUploadEnabled: {
    type: Boolean,
    default: true
  },
  ytdlpCookies: {
    type: String,
    default: '',
    select: false
  },
  ytdlpCookiesUpdatedAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

// Prevent sending password or private yt-dlp cookies back in JSON responses
userSchema.set('toJSON', {
  transform: (document, returnedObject) => {
    delete returnedObject.password;
    delete returnedObject.ytdlpCookies;
  }
});

const User = mongoose.model('User', userSchema);
export default User;
