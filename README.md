# ConnectX – Real-Time Chat Platform 🌊

> A modern, full-featured real-time messaging platform with an ocean-inspired UI, instant communication, voice and video calling, AI-powered chat tools, and privacy-focused features.

<p align="center">
  <a href="https://connect-x-1af38.web.app/"><strong>🌐 Live Demo</strong></a>
</p>

---

## 🌟 Overview

**ConnectX** is a modern real-time communication platform designed to bring messaging, group conversations, voice and video calls, AI-powered assistance, and personalization together in one seamless experience.

Built using React, Node.js, MongoDB, Socket.IO, and WebRTC, ConnectX goes beyond a basic messaging clone by combining real-time synchronization, chat organization, media sharing, AI insights, privacy controls, and a responsive Progressive Web App experience.

Its visual identity is inspired by a calm ocean aesthetic, featuring soft aqua backgrounds, teal and cyan accents, deep navy tones, warm coral highlights, smooth animations, and modern rounded surfaces.

<text color="success" weight="semibold">🚀 Live Application: https://connect-x-1af38.web.app/</text>

---

## ✨ Features

### 🔐 Authentication & User Profiles
- Login and registration with an animated authentication interface.
- JWT-based authentication with automatic token expiration handling.
- Google Sign-In integration using Firebase Admin.
- Two-factor authentication (TOTP).
- Custom profile avatars, bios, and status messages.
- Debounced, case-insensitive user search by name or username.
- Active sessions and device management.

### 💬 Real-Time Messaging
- One-to-one direct messaging.
- Deterministic conversation keys to prevent duplicate direct conversations.
- Real-time message delivery through Socket.IO.
- Infinite-scroll message history with pagination.
- Quoted replies with message previews.
- Automatic date grouping for messages.
- Live typing indicators.
- Message deletion for yourself or everyone.
- Real-time read receipts and delivery indicators.
- Unread message dividers.

### 👥 Groups & Public Rooms
- Create private group conversations.
- Discover and join public rooms.
- Live public room member counts.
- Group administration and member management.
- Promote members to administrators.
- Rename groups and remove members.
- Group ownership management and member self-exit.

### 🟢 Online Presence & Synchronization
- Real-time online and offline presence.
- Multi-tab and multi-device presence tracking.
- Users remain online while at least one authenticated socket connection is active.
- Live message synchronization across connected devices.
- Real-time message deletion propagation.
- Automatic reconnection feedback.

### 📬 Read Receipts & Message Status
- Single tick for sent messages.
- Double ticks for delivered messages.
- Read receipts with visual status distinction.
- Read message indicators in conversation previews.
- Group message read information.
- Read-by details with timestamps.

### 📎 File Sharing & Attachments
- Image sharing: JPG, PNG, WebP, and GIF.
- Full-screen image lightbox.
- Keyboard support for closing the lightbox.
- File sharing for PDF, Word, Excel, PowerPoint, text, and ZIP files.
- File cards with file information and download actions.
- Drag-and-drop file uploads.
- Clipboard paste support.
- Upload progress indicators.
- File upload limit of up to 10 MB per file.

### 📞 Voice & Video Calling
- One-to-one voice calls.
- One-to-one video calls.
- Microphone mute/unmute.
- Camera on/off controls.
- Screen sharing.
- Call history.
- Front and rear camera switching.
- Camera switching using `RTCRtpSender.replaceTrack()`.
- Camera-switch recovery and freeze-frame support.

### 🔔 Notifications & Custom Sounds
- Original synthesized notification sounds.
- Five custom call ringtones:
  - Ocean
  - Wave
  - Horizon
  - Marina
  - Serenade
- Four message notification tones:
  - Bubble
  - Chime
  - Pulse
  - Ripple
- Per-type notification controls.
- Volume adjustment.
- Vibration support.
- Incoming call silence controls.
- Single-tab ringing coordination.
- Web Push notification support.

### 😀 Emojis, GIFs & Stickers
- Emoji picker integration.
- Curated GIF categories.
- GIF search and suggestions.
- Infinite-scroll GIF browsing.
- Recent GIFs and favorites synchronization.
- Vector sticker packs.
- Family-friendly GIF rating defaults.
- GIF autoplay controls.
- Reduced-motion preference support.

### 🤖 ConnectX AI Insights
Powered by Google Gemini, ConnectX integrates AI directly into conversations.

- **Ask AI:** Ask questions about chat history.
- **Chat Summaries:** Summarize conversations.
- **Catch-Up:** Catch up on unread messages.
- **Study Flashcards:** Generate flashcards from conversations.
- **Smart Replies:** Generate contextual replies.
- **Tone Rewrite:** Rewrite messages in different tones.
- **Live Translation:** Translate conversations.
- **Voice Transcription:** Convert voice content into text.
- **AI Modes:** Configure AI as Off, On-Demand, or Auto.
- **Privacy Controls:** Privacy and redaction options for AI interactions.

### 🛡️ Privacy, Security & Account Management
- JWT authentication.
- Google Sign-In.
- Two-factor authentication.
- Password hashing with bcryptjs.
- Helmet security middleware.
- API rate limiting.
- Active device and session management.
- Block and unblock contacts.
- Disappearing messages.
- Custom chat wallpapers.
- Downloadable account data archive.
- Scheduled account deletion with a 14-day grace period.

### 💡 Chat Organization
- Pin conversations and messages.
- Mute conversations.
- Archive chats.
- Star messages.
- Forward messages.
- Mark chats as unread.
- Block and unblock contacts.
- Disappearing messages.
- Custom wallpapers.

### 🌐 Responsive PWA & Accessibility
- Mobile-first responsive interface.
- Progressive Web App support.
- Offline service worker.
- Responsive mobile settings navigation.
- Bottom-sheet interactions.
- Responsive modal system.
- English and Hindi localization.
- Reduced-motion support.
- Mobile-friendly touch targets.

### 🛠️ Administration & Support
- Admin dashboard.
- Moderation tools.
- Support ticket form.
- Terms of Service.
- Privacy Policy.
- Community guidelines.

---

## 🎨 UI & Design System

ConnectX follows a modern ocean-inspired design system built around usability, clarity, and responsive interaction.

| Design Element | Description |
|---|---|
| **Color Palette** | Cyan, teal, deep navy, aqua, and coral accents |
| **Background** | Soft aqua `#F2FAFC` |
| **Typography** | Plus Jakarta Sans and Inter |
| **Theme** | Light-mode-first design |
| **Interactions** | Smooth animations and micro-interactions |
| **Message Bubbles** | Gradient sent messages and clean received message cards |
| **Layout** | Mobile-first responsive design |
| **Components** | Rounded surfaces, layered shadows, and reusable UI components |

---

## 🧰 Tech Stack

| Category | Technologies |
|---|---|
| **Frontend** | React 18, Vite |
| **Styling** | Tailwind CSS |
| **Animations** | Framer Motion |
| **State Management** | Zustand |
| **Internationalization** | react-i18next |
| **Icons** | Lucide React |
| **Emoji Picker** | emoji-picker-react |
| **Notifications** | react-hot-toast |
| **Audio** | Web Audio API, OfflineAudioContext |
| **Backend** | Node.js, Express.js |
| **Realtime** | Socket.IO |
| **Voice & Video** | WebRTC, RTCPeerConnection |
| **Database** | MongoDB, Mongoose |
| **Authentication** | JWT, Firebase Admin |
| **2FA** | Speakeasy |
| **Password Security** | bcryptjs |
| **Security** | Helmet, Rate Limiting |
| **Logging** | Pino |
| **Email** | Nodemailer |
| **AI** | Google Gemini, @google/genai |
| **Push Notifications** | Web Push, VAPID |
| **File Storage** | Local uploads, GridFS fallback |
| **Frontend Hosting** | Firebase Hosting |
| **Backend Hosting** | Render |

---

## 🏗️ Architecture

```text
ConnectX
│
├── client/                         # React + Vite Frontend
│   └── src/
│       ├── api/                     # Axios API client
│       ├── components/
│       │   ├── auth/                 # Authentication components
│       │   ├── chat/                 # Chat and messaging UI
│       │   ├── layout/                # Layout and navigation
│       │   ├── modals/                 # Dialogs and modals
│       │   ├── sidebar/                # Chat list and filters
│       │   └── ui/                     # Reusable UI components
│       ├── hooks/                     # Custom React hooks
│       ├── pages/                     # Application pages
│       ├── store/                     # Zustand stores
│       ├── utils/                     # Utility functions
│       └── webrtc/                    # WebRTC utilities
│
├── server/                          # Express + Socket.IO Backend
│   ├── uploads/                      # Uploaded media
│   └── src/
│       ├── config/                    # Configuration
│       ├── controllers/                # Request controllers
│       ├── middleware/                  # Auth and middleware
│       ├── models/                     # Mongoose models
│       ├── routes/                     # REST API routes
│       ├── services/                   # Storage and presence
│       ├── sockets/                     # Socket event handlers
│       └── utils/                      # Utility scripts
│
├── package.json                      # Root scripts
├── .env                              # Environment variables
└── README.md
```

---

## ⚙️ Getting Started

Follow these instructions to run ConnectX locally.

### Prerequisites

- Node.js 18 or higher
- MongoDB locally or MongoDB Atlas
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/ConnectX.git
cd ConnectX
```

### 2. Install Dependencies

```bash
npm install

cd server
npm install

cd ../client
npm install

cd ..
```

### 3. Configure Environment Variables

Create a `.env` file in the project root.

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=mongodb://127.0.0.1:27017/connectx

JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=7d

CLIENT_URL=http://localhost:5173

MAX_FILE_SIZE_MB=10
UPLOAD_DIR=uploads
```

<text color="warning" weight="medium">Replace placeholder secrets with your own secure values. Never commit credentials, API keys, or production secrets to GitHub.</text>

### 4. Seed the Database

Run the seed script from the project root to populate the database with demo data.

```bash
npm run seed
```

The seed script creates demo users, direct conversations, sample attachments, a public room, and a private group.

### 5. Run the Application

Start both the backend and frontend development servers:

```bash
npm run dev
```

### 6. Open ConnectX

Visit:

**http://localhost:5173**

---

## 👤 Demo Accounts

The seed script provides six demo accounts.

| Name | Username | Email | Password |
|---|---|---|---|
| Aman Verma | `@aman_v` | `aman@example.com` | `Password123!` |
| Riya Sen | `@riya_s` | `riya@example.com` | `Password123!` |
| Priya Sharma | `@priya_sharma` | `priya@example.com` | `Password123!` |
| Rohan Mehta | `@rohan_m` | `rohan@example.com` | `Password123!` |
| Ananya Iyer | `@ananya_i` | `ananya@example.com` | `Password123!` |
| Kabir Joshi | `@kabir_j` | `kabir@example.com` | `Password123!` |

<text color="warning" weight="medium">Demo accounts are available when the seed script has been executed against your database.</text>

---

## 🚀 Deployment

### Backend Deployment

The backend can be deployed using Render, Railway, or a VPS.

#### Example: Render

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Build Command | `npm install` |
| Start Command | `node src/server.js` |

#### Backend Environment Variables

Configure the following variables in your deployment provider:

```env
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_secure_production_secret
CLIENT_URL=https://connect-x-1af38.web.app
NODE_ENV=production
```

### Frontend Deployment

ConnectX frontend is hosted using Firebase Hosting.

Build the frontend:

```bash
npm --prefix client run build
```

Deploy:

```bash
firebase deploy --only hosting
```

---

## 🗄️ Database Maintenance

Available maintenance scripts inside the backend:

| Command | Description |
|---|---|
| `npm run backup` | Creates a timestamped JSON backup of collections |
| `npm run db:reset` | Safely resets the database with production guards |
| `npm run make-admin` | Creates an admin user interactively |
| `npm run seed:stickers` | Seeds official vector sticker packs |

---

## 🎞️ GIF Provider Configuration

ConnectX uses a configurable server-side GIF provider, with GIPHY as the default provider.

Configure these environment variables inside `server/.env`:

```env
GIF_PROVIDER=giphy
GIPHY_API_KEY=your_giphy_api_key
GIF_DEFAULT_RATING=g
GIF_CACHE_TTL_COVERS_SEC=86400
GIF_CACHE_TTL_LISTS_SEC=900
GIF_CACHE_TTL_SEARCH_SEC=300
```

### GIF Integration Details

- API keys are kept server-side and are not exposed to the browser.
- A verified fallback GIF set is available when the API key is not configured.
- Server-side caching helps reduce API usage.
- Rate-limit fallback supports saved results.
- The GIF panel includes required GIPHY attribution.

---

## 📱 Responsive Design Guidelines

ConnectX follows a mobile-first design approach.

- Responsive layouts for mobile, tablet, and desktop.
- Breakpoints ranging from 320px to 1920px+.
- Avoid horizontal overflow.
- Safe-area support for fixed navigation and mobile interfaces.
- Minimum 44 × 44px interactive touch targets.
- Mobile-friendly modal and bottom-sheet experiences.
- Responsive navigation and settings layouts.

---

## 🔊 Audio & Calling Limitations

- Call and message sounds are synthesized using the Web Audio API.
- Notifications when the app is closed depend on the device's notification system.
- Incoming calls are supported while ConnectX is open in a browser tab.
- Incoming calls cannot ring when ConnectX is fully closed.
- `BroadcastChannel` ensures only one browser tab handles ringing.
- Call and camera functionality should be tested on real devices and browsers.

---

## 🧪 Testing Checklist

### Messaging
- [ ] Send and receive messages in real time.
- [ ] Verify read receipts and delivery ticks.
- [ ] Test quoted message replies.
- [ ] Test message deletion for everyone.
- [ ] Test pagination and infinite scroll.
- [ ] Verify typing indicators.
- [ ] Test multi-tab synchronization.

### Groups & Rooms
- [ ] Create a private group.
- [ ] Join a public room.
- [ ] Promote members to administrators.
- [ ] Remove members.
- [ ] Rename groups.
- [ ] Test ownership transfer and leaving groups.

### Voice & Video
- [ ] Test voice calls.
- [ ] Test video calls.
- [ ] Test camera toggle.
- [ ] Test microphone mute.
- [ ] Test screen sharing.
- [ ] Test front/rear camera switching.
- [ ] Test on Wi-Fi and mobile data.

### Notifications
- [ ] Test message sounds.
- [ ] Test call ringtones.
- [ ] Verify volume controls.
- [ ] Test vibration.
- [ ] Test the Silence button.
- [ ] Verify only one tab rings.

### Mobile & PWA
- [ ] Test mobile navigation.
- [ ] Test responsive settings.
- [ ] Test bottom-sheet interactions.
- [ ] Test offline behavior.
- [ ] Test installation as a PWA.
- [ ] Test on Android and iOS browsers.

---

## 🔒 Security Considerations

- Keep JWT secrets and API credentials out of source control.
- Use HTTPS in production.
- Configure Firebase authentication correctly.
- Use secure MongoDB connection strings.
- Configure production CORS restrictions.
- Apply appropriate API rate limits.
- Use strong production secrets.
- Review access control and permissions.
- Avoid exposing sensitive user data through logs or AI requests.

---

## 📌 Project Highlights

- Real-time communication powered by Socket.IO.
- WebRTC voice and video calling.
- Gemini-powered AI chat capabilities.
- Multi-device and multi-tab presence tracking.
- Secure authentication and two-factor authentication.
- Advanced messaging and group management.
- File sharing, GIFs, emojis, and stickers.
- Responsive Progressive Web App.
- Privacy, session, and account management.
- Modern ocean-inspired UI.

---

## 🌐 Live Demo

<text color="success" weight="semibold">Try ConnectX online:</text>

**[https://connect-x-1af38.web.app/](https://connect-x-1af38.web.app/)**

---

## 💬 ConnectX

**Connect more. Communicate better. Stay connected. 🌊**


