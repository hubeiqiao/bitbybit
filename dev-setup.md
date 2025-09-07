# English Speaking Coach - Development Setup

## Prerequisites

1. Node.js 18 or higher
2. Firebase CLI: `npm install -g firebase-tools`
3. API Keys:
   - OpenRouter API key (for AI analysis)
   - ElevenLabs API key (for ASR and TTS)

## Quick Start

### 1. Install Dependencies
```bash
npm install
cd functions && npm install && cd ..
```

### 2. Environment Configuration

Create `.env.local`:
```bash
cp .env.local.example .env.local
```

Fill in your configuration:
```
# Firebase Configuration (get from Firebase Console)
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your-measurement-id

# API Keys
OPENROUTER_API_KEY=your-openrouter-key
ELEVENLABS_API_KEY=your-elevenlabs-key

# Encryption key (generate with: openssl rand -hex 32)
ENCRYPTION_KEY=your-32-byte-hex-key
```

### 3. Firebase Project Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Authentication > Google Sign-in
3. Enable Firestore Database
4. Enable Storage
5. Enable Functions (Blaze plan required for external API calls)

```bash
firebase login
firebase init
# Select: Firestore, Functions, Storage, Emulators
# Choose existing project or create new one
```

### 4. Firebase Authentication Setup

**Important for mobile browsers:** Configure your Firebase Auth domain properly:

1. Go to Firebase Console > Authentication > Settings > Authorized domains
2. Add your development and production domains
3. For mobile Safari/iOS: Enable "One-tap sign-up" might need to be disabled

### 5. Development with Emulators

**Option A: Full Firebase Emulators (Recommended)**
```bash
# Terminal 1: Start Firebase emulators
npm run emulators:with-ui

# Terminal 2: Start Next.js development server  
npm run dev
```

**Option B: Production Firebase + Local Next.js**
```bash
# Set up production Firebase first, then:
npm run dev
```

### 6. Firebase Functions Development

```bash
# Build functions
npm run functions:build

# Watch for changes (development)
npm run functions:dev
```

## Architecture Overview

### Frontend (Next.js + React)
- **PWA Configuration**: Installable app with offline capabilities
- **Authentication**: Firebase Auth with Google Sign-in (mobile-first)
- **Audio Recording**: MediaRecorder API with IndexedDB storage
- **Waveform Visualization**: Canvas-based audio waveform display
- **Real-time Transcript**: Interactive word-level transcript with timestamps

### Backend (Firebase)
- **Firestore**: User data, sessions, progress tracking
- **Storage**: Audio files, generated TTS files
- **Functions**: AI analysis, TTS generation, background sync
- **Authentication**: Secure user sessions and data access

### AI Integration
- **OpenRouter**: GPT-4o-mini for language coaching analysis
- **ElevenLabs**: Scribe v1 (ASR) + TTS v3 (shadowing practice)

## Key Features Implemented

### ✅ Core Features
- [x] Google Authentication (mobile-first)
- [x] Audio Recording with MediaRecorder
- [x] IndexedDB storage for offline functionality
- [x] ElevenLabs ASR with word-level timestamps
- [x] Interactive waveform visualization
- [x] AI-powered language analysis (OpenRouter)
- [x] TTS with shadowing mode
- [x] Mobile-first responsive UI
- [x] PWA configuration

### 🔄 In Development
- [ ] Streak tracking and calendar
- [ ] Personal Topic Library
- [ ] Collocation Library  
- [ ] Weekly summary analysis
- [ ] Background sync for uploads
- [ ] Service worker for offline mode

## File Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes (transcribe, analyze, tts)
│   ├── layout.tsx         # Root layout with auth provider
│   └── page.tsx          # Main dashboard
├── components/
│   ├── auth/             # Authentication components
│   ├── dashboard/        # Main app views
│   ├── recording/        # Audio recording & playback
│   └── tts/             # Text-to-speech features
├── contexts/
│   └── AuthContext.tsx  # Firebase auth context
├── hooks/
│   └── useMediaRecorder.ts # Audio recording hook
└── lib/
    ├── firebase.ts       # Firebase configuration
    └── audioStorage.ts   # IndexedDB storage manager

functions/src/
└── index.ts             # Firebase Cloud Functions

public/
├── manifest.json        # PWA manifest
└── icons/              # PWA icons
```

## API Usage & Costs

### OpenRouter (AI Analysis)
- Model: `openai/gpt-4o-mini`
- Cost: ~$0.00015 per request (500 tokens avg)
- Rate limits: Depends on your OpenRouter plan

### ElevenLabs
- **ASR**: Scribe v1 - $0.0025 per minute
- **TTS**: Turbo v2.5 - $0.20 per 1K characters
- Free tier: 10K characters TTS + 3 hours ASR per month

## Deployment

### Vercel (Frontend)
```bash
# Build and deploy to Vercel
npm run build
vercel --prod
```

### Firebase (Backend)
```bash
# Deploy functions and rules
firebase deploy
```

## Troubleshooting

### Common Issues

**1. Microphone Permission Denied**
- Ensure HTTPS in production
- Check browser settings
- iOS Safari: May need user gesture before permission request

**2. Firebase Auth Domain Issues**  
- Verify authorized domains in Firebase Console
- Mobile browsers: May need redirect instead of popup

**3. Functions Cold Start Delays**
- First request may take 10-30 seconds
- Consider Firebase Functions pricing plan for better performance

**4. Audio Recording Issues**
- Check MediaRecorder support: `MediaRecorder.isTypeSupported()`
- iOS Safari: Prefers MP4/AAC over WebM
- Chrome: WebM with Opus codec recommended

**5. IndexedDB Storage**
- Request persistent storage: `navigator.storage.persist()`
- Monitor storage quota: `navigator.storage.estimate()`

## Security Notes

- API keys are encrypted before storing in Firestore
- All user data is private by default (Firestore rules)
- Audio files are scoped to user ID (Storage rules)
- Functions validate user authentication
- No content logging in production

## Performance Optimization

- Audio chunks saved every 2 seconds during recording
- TTS results cached in browser for repeated playback
- Waveform rendered with Canvas for smooth performance
- Background sync for pending uploads when online
- PWA caching for static assets and API responses