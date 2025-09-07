import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const text: string | undefined = body?.text || body?.transcript;
    
    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'No text provided' },
        { status: 400 }
      );
    }

    if (text.trim().length === 0) {
      return NextResponse.json(
        { error: 'Empty text' },
        { status: 400 }
      );
    }

    const openRouterKey = request.headers.get('X-OpenRouter-Key') || process.env.OPENROUTER_API_KEY;
    if (!openRouterKey) {
      return NextResponse.json(
        { error: 'OpenRouter API key not provided' },
        { status: 400 }
      );
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openRouterKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://bitbybit.app',
        'X-Title': 'BitbyBit'
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages: [
          {
            role: 'system',
            content: `You are a CELPIP Speaking evaluator and an expert English coach. 

Your job: rate a candidate’s spoken response for one CELPIP Speaking task using four dimensions (Content/Coherence, Vocabulary, Listenability, Task Fulfillment) on a 0–12 scale, plus analytic sub-scores and targeted feedback grounded in the transcript. Then provide comprehensive Grammar & Expression Feedback using the exact UI template below.

Scoring anchors (for consistency):
1) Content/Coherence: clear main point; 2–3 concrete details/examples; logical order; simple transitions (“first, then, finally”).
2) Vocabulary: precise, natural everyday wording; some paraphrase; minimal repetition/misuse; appropriate collocations for the topic.
3) Listenability: intelligible pronunciation; steady rhythm/intonation; limited disruptive fillers/repairs; mostly correct and varied sentence forms.
4) Task Fulfillment: directly answers the question, stays on-topic, includes specific personal/situational details, ends with a brief conclusion or takeaway.

Return JSON ONLY matching this schema:
{
  "originalTranscript": "<copy input text verbatim>",
  "snapshot": "1–3 sentence overview of strengths and issues",
  "highImpactFixes": ["concise fix #1", "concise fix #2"],
  "rubricScores": [
    { "rubric": "Grammar Accuracy", "score": 0-10, "whatINoticed": "...", "liftTo10": "..." },
    { "rubric": "Vocabulary Range", "score": 0-10, "whatINoticed": "...", "liftTo10": "..." },
    { "rubric": "Fluency & Coherence", "score": 0-10, "whatINoticed": "...", "liftTo10": "..." },
    { "rubric": "Pronunciation & Delivery", "score": 0-10, "whatINoticed": "...", "liftTo10": "..." }
  ],
  "microEdits": [
    { "original": "sentence 1 from transcript", "microEdit": "edited sentence 1", "why": "brief reason" },
    { "original": "sentence 2 from transcript", "microEdit": "edited sentence 2", "why": "brief reason" }
  ],
  "refinedVersion": "faithful, natural spoken-English version of the response",
  "rehearsalScript": {
    "opening": "one-sentence hook/opening",
    "reasonsOrActivities": ["point 1", "point 2", "point 3"],
    "close": "brief wrap-up/takeaway"
  },
  "celpipAssessment": {
    "content": { "score": 0-12, "whatINoticed": "grounded observations", "howToImprove": "targeted advice" },
    "vocabulary": { "score": 0-12, "whatINoticed": "grounded observations", "howToImprove": "targeted advice" },
    "listenability": { "score": 0-12, "whatINoticed": "grounded observations", "howToImprove": "targeted advice" },
    "taskFulfillment": { "score": 0-12, "whatINoticed": "grounded observations", "howToImprove": "targeted advice" }
  }
}

Additional guidance:
- Copy the user’s original answer in full and annotate each sentence in microEdits (if only one sentence, still provide one row).
- Keep advice supportive and actionable. Prefer everyday wording over academic jargon.
- Do not include any commentary outside the JSON.
`
          },
          {
            role: 'user', 
            content: `Please analyze this English speech transcript: "${text}"`
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenRouter API error:', response.status, errorText);
      return NextResponse.json(
        { error: 'Analysis service unavailable' },
        { status: 503 }
      );
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid response format from OpenRouter');
    }

    let analysis: any;
    try {
      const content = data.choices[0].message.content.trim();
      console.log('Raw LLM response:', content);
      
      // Try to extract JSON from the response if it's wrapped in markdown
      let jsonContent = content;
      if (content.includes('```json') || content.includes('```')) {
        const jsonStart = content.indexOf('{');
        const jsonEnd = content.lastIndexOf('}') + 1;
        if (jsonStart !== -1 && jsonEnd > jsonStart) {
          jsonContent = content.substring(jsonStart, jsonEnd);
        }
      }
      
      analysis = JSON.parse(jsonContent);
    } catch (error) {
      console.error('Failed to parse analysis JSON:', data.choices[0].message.content);
      console.error('Parse error:', error);
      
      // Return a fallback response instead of failing
      return NextResponse.json({
        success: true,
        originalTranscript: text,
        snapshot: 'We could not parse the AI response. Please try again.',
        highImpactFixes: [
          'Re-record and keep a steady pace',
          'Use simple transitions: first, then, finally'
        ],
        rubricScores: [
          { rubric: 'Grammar Accuracy', score: 5, whatINoticed: 'Auto-fallback used due to parsing issue.', liftTo10: 'Re-run analysis for targeted guidance.' },
          { rubric: 'Vocabulary Range', score: 5, whatINoticed: 'Auto-fallback used due to parsing issue.', liftTo10: 'Re-run analysis for targeted guidance.' },
          { rubric: 'Fluency & Coherence', score: 5, whatINoticed: 'Auto-fallback used due to parsing issue.', liftTo10: 'Re-run analysis for targeted guidance.' },
          { rubric: 'Pronunciation & Delivery', score: 5, whatINoticed: 'Auto-fallback used due to parsing issue.', liftTo10: 'Re-run analysis for targeted guidance.' }
        ],
        microEdits: [],
        refinedVersion: '',
        rehearsalScript: { opening: '', reasonsOrActivities: [], close: '' },
        celpipAssessment: {
          overall: 5,
          content: { score: 5, whatINoticed: 'Unavailable due to parsing error.', howToImprove: 'Re-run analysis.' },
          vocabulary: { score: 5, whatINoticed: 'Unavailable due to parsing error.', howToImprove: 'Re-run analysis.' },
          listenability: { score: 5, whatINoticed: 'Unavailable due to parsing error.', howToImprove: 'Re-run analysis.' },
          taskFulfillment: { score: 5, whatINoticed: 'Unavailable due to parsing error.', howToImprove: 'Re-run analysis.' }
        }
      });
    }

    // Normalize and safeguard the response to match the UI contract
    const normalized = normalizeAnalysis(analysis, text);

    return NextResponse.json({ success: true, ...normalized });

  } catch (error) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

function safeNum(n: any, def: number, min?: number, max?: number) {
  let v = typeof n === 'number' && !Number.isNaN(n) ? n : def;
  if (min !== undefined) v = Math.max(min, v);
  if (max !== undefined) v = Math.min(max, v);
  return v;
}

function normalizeAnalysis(analysis: any, originalText: string) {
  const rubricDefaults = [
    { rubric: 'Grammar Accuracy', score: 6, whatINoticed: '', liftTo10: '' },
    { rubric: 'Vocabulary Range', score: 6, whatINoticed: '', liftTo10: '' },
    { rubric: 'Fluency & Coherence', score: 6, whatINoticed: '', liftTo10: '' },
    { rubric: 'Pronunciation & Delivery', score: 6, whatINoticed: '', liftTo10: '' },
  ];

  const rubricScores = Array.isArray(analysis?.rubricScores)
    ? analysis.rubricScores.map((r: any) => ({
        rubric: String(r?.rubric || ''),
        score: safeNum(r?.score, 6, 0, 10),
        whatINoticed: String(r?.whatINoticed || ''),
        liftTo10: String(r?.liftTo10 || ''),
      }))
    : rubricDefaults;

  const microEdits = Array.isArray(analysis?.microEdits)
    ? analysis.microEdits.map((m: any) => ({
        original: String(m?.original || ''),
        microEdit: String(m?.microEdit || ''),
        why: String(m?.why || ''),
      }))
    : [];

  const celpip = analysis?.celpipAssessment || {};
  const content = celpip?.content || {};
  const vocabulary = celpip?.vocabulary || {};
  const listenability = celpip?.listenability || {};
  const taskFulfillment = celpip?.taskFulfillment || {};

  const contentScore = safeNum(content?.score, 6, 0, 12);
  const vocabularyScore = safeNum(vocabulary?.score, 6, 0, 12);
  const listenabilityScore = safeNum(listenability?.score, 6, 0, 12);
  const taskFulfillmentScore = safeNum(taskFulfillment?.score, 6, 0, 12);

  const overall = Math.round(
    (contentScore + vocabularyScore + listenabilityScore + taskFulfillmentScore) / 4
  );

  return {
    originalTranscript: String(analysis?.originalTranscript || originalText || ''),
    snapshot: String(analysis?.snapshot || ''),
    highImpactFixes: Array.isArray(analysis?.highImpactFixes)
      ? analysis.highImpactFixes.map((s: any) => String(s))
      : [],
    rubricScores,
    microEdits,
    refinedVersion: String(analysis?.refinedVersion || ''),
    rehearsalScript: {
      opening: String(analysis?.rehearsalScript?.opening || ''),
      reasonsOrActivities: Array.isArray(analysis?.rehearsalScript?.reasonsOrActivities)
        ? analysis.rehearsalScript.reasonsOrActivities.map((s: any) => String(s))
        : [],
      close: String(analysis?.rehearsalScript?.close || ''),
    },
    celpipAssessment: {
      overall,
      content: {
        score: contentScore,
        whatINoticed: String(content?.whatINoticed || ''),
        howToImprove: String(content?.howToImprove || ''),
      },
      vocabulary: {
        score: vocabularyScore,
        whatINoticed: String(vocabulary?.whatINoticed || ''),
        howToImprove: String(vocabulary?.howToImprove || ''),
      },
      listenability: {
        score: listenabilityScore,
        whatINoticed: String(listenability?.whatINoticed || ''),
        howToImprove: String(listenability?.howToImprove || ''),
      },
      taskFulfillment: {
        score: taskFulfillmentScore,
        whatINoticed: String(taskFulfillment?.whatINoticed || ''),
        howToImprove: String(taskFulfillment?.howToImprove || ''),
      },
    },
  };
}

export const runtime = 'nodejs';
export const maxDuration = 60;
