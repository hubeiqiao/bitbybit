"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateWeeklySummary = exports.encryptUserApiKey = exports.generateTTS = exports.transcribeAudio = exports.analyzeTranscript = void 0;
const https_1 = require("firebase-functions/v2/https");
const params_1 = require("firebase-functions/params");
const admin = __importStar(require("firebase-admin"));
const node_fetch_1 = __importDefault(require("node-fetch"));
const crypto_1 = require("crypto");
admin.initializeApp();
const openRouterKey = (0, params_1.defineSecret)("OPENROUTER_API_KEY");
const elevenLabsKey = (0, params_1.defineSecret)("ELEVENLABS_API_KEY");
const encryptionKey = (0, params_1.defineSecret)("ENCRYPTION_KEY");
exports.analyzeTranscript = (0, https_1.onCall)({
    secrets: [openRouterKey],
    cors: true,
}, async (request) => {
    const { transcript, userId } = request.data;
    if (!request.auth || request.auth.uid !== userId) {
        throw new Error("Unauthorized");
    }
    if (!transcript || transcript.trim().length === 0) {
        throw new Error("No transcript provided");
    }
    try {
        const response = await (0, node_fetch_1.default)("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openRouterKey.value()}`,
                "Content-Type": "application/json",
                "HTTP-Referer": "https://englishspeakingcoach.com",
                "X-Title": "English Speaking Coach"
            },
            body: JSON.stringify({
                model: "gpt-oss-120b",
                messages: [
                    {
                        role: "system",
                        content: `You are an expert English language coach specializing in CELPIP-style speaking assessment. 

Analyze the provided English speech transcript and provide:

1. **Grammar & Expression Issues**: Identify specific errors with supportive explanations
2. **CELPIP-Style Alignment**: Provide approximate alignment (not official score) with:
   - Content/Coherence: How well ideas are organized and connected
   - Vocabulary: Range and appropriateness of word choice
   - Listenability: Clarity and fluency indicators from the text
   - Task Fulfillment: How well the response addresses the topic

3. **Improved Version**: Rewrite the text naturally while preserving the speaker's intended meaning

Format your response as JSON:
{
  "issues": [
    {
      "type": "grammar|vocabulary|coherence|clarity", 
      "original": "problematic phrase",
      "suggestion": "corrected phrase",
      "explanation": "brief supportive explanation"
    }
  ],
  "celpipAlignment": {
    "content": { "level": "M|M+|M++|L|L+|L++", "rationale": "brief explanation" },
    "vocabulary": { "level": "M|M+|M++|L|L+|L++", "rationale": "brief explanation" },
    "listenability": { "level": "M|M+|M++|L|L+|L++", "rationale": "brief explanation" },
    "taskFulfillment": { "level": "M|M+|M++|L|L+|L++", "rationale": "brief explanation" }
  },
  "improvedVersion": "naturally rewritten text preserving meaning"
}

Be supportive and encouraging while providing constructive feedback.`
                    },
                    {
                        role: "user",
                        content: `Please analyze this English speech transcript: "${transcript}"`
                    }
                ],
                temperature: 0.7,
                max_tokens: 1000
            })
        });
        const data = await response.json();
        const analysis = JSON.parse(data.choices[0].message.content);
        return {
            success: true,
            analysis
        };
    }
    catch (error) {
        console.error("Analysis error:", error);
        throw new Error("Failed to analyze transcript");
    }
});
exports.transcribeAudio = (0, https_1.onCall)({
    secrets: [elevenLabsKey],
    cors: true,
    timeoutSeconds: 300,
}, async (request) => {
    const { audioUrl, userId } = request.data;
    if (!request.auth || request.auth.uid !== userId) {
        throw new Error("Unauthorized");
    }
    try {
        const audioResponse = await (0, node_fetch_1.default)(audioUrl);
        const audioBuffer = await audioResponse.buffer();
        const formData = new FormData();
        formData.append('audio', new Blob([new Uint8Array(audioBuffer)]), 'recording.webm');
        formData.append('model', 'eleven_english_sts_v2');
        formData.append('response_format', 'json');
        formData.append('timestamp_granularities[]', 'word');
        const response = await (0, node_fetch_1.default)("https://api.elevenlabs.io/v1/speech-to-text", {
            method: "POST",
            headers: {
                "xi-api-key": elevenLabsKey.value(),
            },
            body: formData
        });
        const result = await response.json();
        return {
            success: true,
            transcript: result.text,
            words: result.words || [],
            duration: result.duration
        };
    }
    catch (error) {
        console.error("Transcription error:", error);
        throw new Error("Failed to transcribe audio");
    }
});
exports.generateTTS = (0, https_1.onCall)({
    secrets: [elevenLabsKey],
    cors: true,
    timeoutSeconds: 60,
}, async (request) => {
    const { text, userId, voiceId = "21m00Tcm4TlvDq8ikWAM" } = request.data;
    if (!request.auth || request.auth.uid !== userId) {
        throw new Error("Unauthorized");
    }
    try {
        const response = await (0, node_fetch_1.default)(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?optimize_streaming_latency=3&output_format=mp3_44100_128`, {
            method: "POST",
            headers: {
                "xi-api-key": elevenLabsKey.value(),
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                text,
                model_id: "eleven_turbo_v2_5",
                voice_settings: {
                    stability: 0.5,
                    similarity_boost: 0.8,
                    style: 0.0,
                    use_speaker_boost: true
                }
            })
        });
        if (!response.ok) {
            throw new Error(`TTS API error: ${response.statusText}`);
        }
        const audioBuffer = await response.buffer();
        const bucket = admin.storage().bucket();
        const fileName = `users/${userId}/tts/${Date.now()}-${(0, crypto_1.randomBytes)(8).toString('hex')}.mp3`;
        const file = bucket.file(fileName);
        await file.save(audioBuffer, {
            metadata: {
                contentType: 'audio/mpeg',
                metadata: {
                    userId,
                    generatedAt: new Date().toISOString(),
                }
            }
        });
        const [downloadURL] = await file.getSignedUrl({
            action: 'read',
            expires: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
        });
        return {
            success: true,
            audioUrl: downloadURL,
            fileName
        };
    }
    catch (error) {
        console.error("TTS generation error:", error);
        throw new Error("Failed to generate TTS");
    }
});
exports.encryptUserApiKey = (0, https_1.onCall)({
    secrets: [encryptionKey],
    cors: true,
}, async (request) => {
    const { apiKey, service, userId } = request.data;
    if (!request.auth || request.auth.uid !== userId) {
        throw new Error("Unauthorized");
    }
    try {
        // Simple hash-based encryption for demo purposes
        // In production, use proper encryption
        const hash = (0, crypto_1.createHash)('sha256').update(apiKey + encryptionKey.value()).digest('hex');
        await admin.firestore()
            .collection('user-settings')
            .doc(userId)
            .set({
            [`${service}ApiKey`]: hash,
            [`${service}UpdatedAt`]: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        return { success: true };
    }
    catch (error) {
        console.error("Encryption error:", error);
        throw new Error("Failed to encrypt API key");
    }
});
exports.generateWeeklySummary = (0, https_1.onCall)({
    secrets: [openRouterKey],
    cors: true,
}, async (request) => {
    const { userId, startDate, endDate } = request.data;
    if (!request.auth || request.auth.uid !== userId) {
        throw new Error("Unauthorized");
    }
    try {
        const sessionsSnapshot = await admin.firestore()
            .collection('users')
            .doc(userId)
            .collection('sessions')
            .where('createdAt', '>=', new Date(startDate))
            .where('createdAt', '<=', new Date(endDate))
            .where('finalVersion', '==', true)
            .orderBy('createdAt')
            .get();
        const sessions = sessionsSnapshot.docs.map(doc => (Object.assign({ id: doc.id }, doc.data())));
        if (sessions.length === 0) {
            return {
                success: true,
                summary: "No completed sessions found for this week."
            };
        }
        const transcripts = sessions
            .filter(s => s.transcript)
            .map(s => s.transcript)
            .join('\n\n---\n\n');
        const response = await (0, node_fetch_1.default)("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openRouterKey.value()}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "gpt-oss-120b",
                messages: [
                    {
                        role: "system",
                        content: `You are an expert English language coach. Analyze this week's collection of final practice session transcripts and provide:

1. **Overall Progress**: Key improvements and patterns observed
2. **Grammar & Expression Patterns**: Common issues that appeared across multiple sessions
3. **Vocabulary Development**: Notable vocabulary usage and areas for expansion  
4. **Fluency & Coherence**: Observations about speaking flow and organization
5. **Recommendations**: Specific suggestions for next week's focus areas

Format as a supportive, detailed weekly progress report.`
                    },
                    {
                        role: "user",
                        content: `Here are this week's final practice transcripts:\n\n${transcripts}`
                    }
                ],
                temperature: 0.7,
                max_tokens: 1500
            })
        });
        const data = await response.json();
        const summary = data.choices[0].message.content;
        await admin.firestore()
            .collection('users')
            .doc(userId)
            .collection('weekly-summaries')
            .add({
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            summary,
            sessionCount: sessions.length,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        return {
            success: true,
            summary,
            sessionCount: sessions.length
        };
    }
    catch (error) {
        console.error("Weekly summary error:", error);
        throw new Error("Failed to generate weekly summary");
    }
});
//# sourceMappingURL=index.js.map