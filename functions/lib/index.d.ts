export declare const analyzeTranscript: import("firebase-functions/v2/https").CallableFunction<any, Promise<{
    success: boolean;
    analysis: any;
}>>;
export declare const transcribeAudio: import("firebase-functions/v2/https").CallableFunction<any, Promise<{
    success: boolean;
    transcript: any;
    words: any;
    duration: any;
}>>;
export declare const generateTTS: import("firebase-functions/v2/https").CallableFunction<any, Promise<{
    success: boolean;
    audioUrl: string;
    fileName: string;
}>>;
export declare const encryptUserApiKey: import("firebase-functions/v2/https").CallableFunction<any, Promise<{
    success: boolean;
}>>;
export declare const generateWeeklySummary: import("firebase-functions/v2/https").CallableFunction<any, Promise<{
    success: boolean;
    summary: string;
    sessionCount?: undefined;
} | {
    success: boolean;
    summary: any;
    sessionCount: number;
}>>;
//# sourceMappingURL=index.d.ts.map