# English Speaking Coach 🎙️

A mobile-first Progressive Web App (PWA) that helps users practice English speaking daily with AI-powered feedback and personalized coaching.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Next.js](https://img.shields.io/badge/Next.js-15.5.2-black)
![Firebase](https://img.shields.io/badge/Firebase-12.2.1-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)

## 🌟 Features

### ✅ Implemented Core Features

- **🎯 Daily Practice System**: Guided daily speaking practice with CELPIP-style topics
- **🎙️ High-Quality Audio Recording**: MediaRecorder API with smart codec negotiation
- **📊 Interactive Waveform**: Canvas-based visualization with clickable transcript
- **🤖 AI Language Analysis**: GPT-4o-mini powered grammar and expression feedback
- **📈 CELPIP-Style Assessment**: Approximate alignment scoring (non-official)
- **🗣️ Shadowing Practice**: TTS-powered phrase-by-phrase practice mode
- **📱 Mobile-First Design**: Optimized for mobile devices with PWA capabilities
- **🔐 Secure Authentication**: Google Sign-in with mobile-friendly implementation
- **💾 Offline Capabilities**: IndexedDB storage with background sync
- **⚡ Real-Time Transcription**: ElevenLabs Scribe v1 with word-level timestamps

### 🚧 Planned Features

- **📅 Streak Tracking**: Visual calendar with progress indicators
- **📚 Personal Topic Library**: Organize practice sessions by topic
- **📝 Collocation Library**: Save and practice vocabulary and phrases
- **📋 Weekly Summaries**: Detailed progress reports and recommendations
- **🔄 Background Sync**: Automatic upload when connection is restored

## 🛠️ Technology Stack

### Frontend
- **Next.js 15** with App Router and Turbopack
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **PWA** with next-pwa for offline functionality
- **Canvas API** for waveform visualization

### Backend & Services
- **Firebase Authentication** (Google Sign-in)
- **Firestore Database** (user data, sessions, progress)
- **Firebase Storage** (audio files, generated content)
- **Firebase Functions** (AI processing, background tasks)
- **OpenRouter** (GPT-4o-mini for language analysis)
- **ElevenLabs** (Scribe v1 for ASR, TTS v3 for shadowing)

### Storage & Offline
- **IndexedDB** (offline audio recording)
- **Service Worker** (caching and background sync)
- **Storage API** (persistent storage requests)

## 🚀 Quick Start

### Prerequisites
```bash
# Install Node.js 18+ and Firebase CLI
npm install -g firebase-tools
```

### 1. Clone and Install
```bash
git clone <repository-url>
cd english-speaking-coach
npm install
cd functions && npm install && cd ..
```

### 2. Environment Setup
```bash
cp .env.local.example .env.local
# Fill in your Firebase config and API keys
```

### 3. Firebase Project
1. Create project at [Firebase Console](https://console.firebase.google.com)
2. Enable Authentication (Google), Firestore, Storage, Functions
3. Configure authorized domains for your domain

### 4. Development
```bash
# Option A: With Firebase Emulators (Recommended)
npm run emulators:with-ui  # Terminal 1
npm run dev                # Terminal 2

# Option B: Production Firebase
npm run dev
```

### 5. Production Deployment
```bash
# Frontend (Vercel)
npm run build
vercel --prod

# Backend (Firebase)
firebase deploy
```

## 📖 Detailed Setup Guide

See [dev-setup.md](./dev-setup.md) for complete development setup instructions, troubleshooting, and deployment guides.

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Mobile PWA    │    │   Firebase       │    │   AI Services   │
│                 │    │                  │    │                 │
│ • Next.js UI    │◄──►│ • Authentication │◄──►│ • OpenRouter    │
│ • Audio Recording│    │ • Firestore DB   │    │ • ElevenLabs    │
│ • Waveform      │    │ • Storage        │    │                 │
│ • IndexedDB     │    │ • Functions      │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## 🎯 User Journey

1. **Sign In**: Google authentication with mobile-optimized flow
2. **Daily Topic**: Receive CELPIP-style speaking topic (1-2 minutes)
3. **Record**: High-quality audio recording with real-time duration tracking
4. **Review**: Interactive waveform player with variable speed control
5. **Analyze**: AI-powered grammar, vocabulary, and fluency feedback
6. **Practice**: Shadowing mode with improved version of their speech
7. **Progress**: Track daily streaks and improvement over time

## 🔧 Key Components

### Audio Recording (`useMediaRecorder`)
- Smart codec negotiation (WebM Opus → MP4 AAC fallback)
- Chunked recording with IndexedDB persistence
- Screen Wake Lock during recording
- Microphone permission handling

### Waveform Visualization (`WaveformPlayer`)
- Canvas-based real-time waveform rendering
- Interactive transcript with word-level timing
- Confidence indicators for transcription accuracy
- Scrubbing and playback controls

### AI Analysis Pipeline
1. **ASR**: ElevenLabs Scribe v1 → transcript + word timestamps
2. **Analysis**: OpenRouter GPT-4o-mini → grammar feedback + CELPIP alignment
3. **TTS**: ElevenLabs TTS v3 → shadowing practice audio

### Mobile-First Design
- Touch-optimized recording controls
- Responsive layout (mobile → tablet → desktop)
- PWA installability with native app feel
- Offline-first data management

## 📊 Performance & Costs

### Expected Usage Costs (per user/month)
- **OpenRouter**: ~$0.05 (300 analyses at $0.00015 each)
- **ElevenLabs ASR**: ~$0.75 (30 sessions × 1 min × $0.025)
- **ElevenLabs TTS**: ~$2.00 (10K characters × $0.20/1K)
- **Firebase**: ~$0.10 (Firestore reads/writes, Storage)
- **Total**: ~$2.90 per active user per month

### Performance Metrics
- **First Load**: ~2-3 seconds (PWA cached)
- **Recording Start**: <500ms (permission granted)
- **Transcription**: 5-15 seconds (depending on length)
- **AI Analysis**: 3-8 seconds (GPT-4o-mini)
- **TTS Generation**: 2-5 seconds per phrase

## 🔒 Security & Privacy

- **Private by default**: All user data scoped to authenticated user
- **Encrypted API keys**: User-provided keys encrypted before storage
- **No content logging**: Audio and transcripts not logged in production
- **HTTPS only**: All communications encrypted
- **Firestore Rules**: Database access restricted to data owners
- **Storage Rules**: Audio files accessible only by creators

## 🧪 Testing

### Manual Testing Checklist
- [ ] Google Sign-in (mobile Safari, Chrome Android)
- [ ] Microphone permission flow
- [ ] Audio recording (various lengths)
- [ ] Waveform visualization accuracy
- [ ] Transcription with word-level timing
- [ ] AI analysis quality and speed
- [ ] TTS shadowing mode
- [ ] Offline recording and sync
- [ ] PWA installation

### Browser Support
- ✅ Chrome 80+ (Android/Desktop)
- ✅ Safari 14+ (iOS/macOS)
- ✅ Firefox 80+ (Android/Desktop)
- ⚠️ Edge 80+ (limited testing)

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Firebase** for seamless backend infrastructure
- **ElevenLabs** for state-of-the-art speech technology
- **OpenRouter** for democratizing AI model access
- **CELPIP** for English proficiency assessment framework
- **Next.js team** for the excellent React framework

## 📞 Support

For questions, issues, or feature requests:
- 📧 Email: support@englishspeakingcoach.com
- 🐛 Issues: [GitHub Issues](https://github.com/your-org/english-speaking-coach/issues)
- 💬 Discussions: [GitHub Discussions](https://github.com/your-org/english-speaking-coach/discussions)

---

**Built with ❤️ for English language learners worldwide**
