import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  // Add a small delay to simulate API call
  await new Promise(resolve => setTimeout(resolve, 2000));

  const { text } = await request.json();

  // Mock comprehensive analysis based on the transcript
  return NextResponse.json({
    success: true,
    originalTranscript: text,
    snapshot: "Your response demonstrates intermediate-level English with good topic understanding. Key areas for improvement include idiom accuracy ('First of' → 'First of all') and vocabulary precision ('stable sleeping routine' → 'consistent sleep routine'). Overall, you communicate your ideas clearly with some minor grammatical and lexical adjustments needed.",
    highImpactFixes: [
      "Replace 'First of' with 'First of all' - complete the common idiom",
      "Use 'consistent' instead of 'stable' for routines - more natural collocation",
      "Add transitional phrases between main points for better flow",
      "Consider using more specific vocabulary for health benefits"
    ],
    rubricScores: [
      {
        rubric: "Grammar Accuracy",
        score: 7,
        whatINoticed: "Generally correct sentence structure with one incomplete idiom ('First of' instead of 'First of all'). Verb tenses are used appropriately.",
        liftTo10: "Master common idioms and expressions. Practice complex sentence structures with varied conjunctions."
      },
      {
        rubric: "Vocabulary Range",
        score: 6,
        whatINoticed: "Good topic-appropriate vocabulary but some awkward collocations ('stable sleeping routine'). Shows understanding of health-related terms.",
        liftTo10: "Use more precise collocations ('consistent sleep routine'). Incorporate more sophisticated vocabulary and synonyms to avoid repetition."
      },
      {
        rubric: "Fluency & Coherence",
        score: 7,
        whatINoticed: "Ideas flow logically and the response stays on topic. Good use of 'First of all' structure, though could benefit from more connecting phrases.",
        liftTo10: "Add more transitional phrases ('Furthermore', 'In addition', 'As a result'). Use discourse markers to signal relationships between ideas."
      },
      {
        rubric: "Pronunciation & Delivery",
        score: 8,
        whatINoticed: "Clear articulation and natural rhythm. Word stress appears appropriate for the context.",
        liftTo10: "Focus on intonation patterns for emphasis. Practice stress-timing in longer sentences."
      }
    ],
    microEdits: [
      {
        original: "First of, it's important to build a stable sleeping routine",
        microEdit: "First of all, it's important to establish a consistent sleep routine",
        why: "Complete the idiom 'First of all' and use 'consistent sleep routine' (more natural) + 'establish' (more precise verb)"
      },
      {
        original: "it's important to build a stable sleeping routine",
        microEdit: "it's crucial to establish a consistent sleep routine",
        why: "'Crucial' is stronger than 'important', 'establish' is more precise than 'build' for routines"
      }
    ],
    refinedVersion: "First of all, it's crucial to establish a consistent sleep routine. This fundamental practice serves as the foundation for both physical and mental well-being, helping to regulate your body's natural circadian rhythm and improve overall quality of life.",
    rehearsalScript: {
      opening: "First of all, it's crucial to establish a consistent sleep routine.",
      reasonsOrActivities: [
        "This helps regulate your body's natural circadian rhythm",
        "It improves both physical and mental well-being", 
        "A consistent routine enhances overall quality of life"
      ],
      close: "By prioritizing regular sleep patterns, you're investing in your long-term health and daily performance."
    },
    celpipAssessment: {
      overall: 7,
      content: {
        score: 7,
        whatINoticed: "Clear main point with 2-3 concrete details about sleep routine benefits. Logical organization with simple transitions. Ideas are well-connected and show good understanding of the topic.",
        howToImprove: "Add more specific examples ('I go to bed at 10 PM every night'). Use varied transitional phrases ('Furthermore', 'As a result'). Include personal experiences to make it more engaging."
      },
      vocabulary: {
        score: 6,
        whatINoticed: "Natural everyday vocabulary with some topic-appropriate terms. Minor collocation issues ('stable sleeping routine' vs 'consistent sleep routine'). Good paraphrasing ability shown.",
        howToImprove: "Master precise collocations for common topics. Expand vocabulary range with synonyms. Practice academic health terminology ('circadian rhythm', 'sleep hygiene')."
      },
      listenability: {
        score: 7,
        whatINoticed: "Intelligible pronunciation with steady rhythm. Natural intonation patterns. Limited disruptive fillers. Sentence structures are mostly correct and show some variety.",
        howToImprove: "Focus on word stress in multi-syllable words. Practice linking sounds between words. Work on intonation for emphasis and contrast."
      },
      taskFulfillment: {
        score: 7,
        whatINoticed: "Directly answers the question about health advice. Stays on-topic throughout. Includes specific details about sleep routines. Provides clear personal/situational context.",
        howToImprove: "Add a brief conclusion that summarizes your main point. Include more personal details ('In my experience...'). Consider mentioning specific health benefits."
      }
    }
  });
}

export const runtime = 'nodejs';
export const maxDuration = 30;