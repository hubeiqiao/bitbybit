'use client';

import { useState } from 'react';

interface MicroEdit {
  original: string;
  microEdit: string;
  why: string;
}

interface RubricScore {
  rubric: string;
  score: number;
  whatINoticed: string;
  liftTo10: string;
}

interface AnalysisData {
  originalTranscript: string;
  snapshot: string;
  highImpactFixes: string[];
  rubricScores: RubricScore[];
  microEdits: MicroEdit[];
  refinedVersion: string;
  rehearsalScript: {
    opening: string;
    reasonsOrActivities: string[];
    close: string;
  };
  celpipAssessment: {
    overall: number;
    content: { score: number; whatINoticed: string; howToImprove: string };
    vocabulary: { score: number; whatINoticed: string; howToImprove: string };
    listenability: { score: number; whatINoticed: string; howToImprove: string };
    taskFulfillment: { score: number; whatINoticed: string; howToImprove: string };
  };
}

interface AnalysisViewProps {
  data: AnalysisData;
}

export default function AnalysisView({ data }: AnalysisViewProps) {
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [showReasoning, setShowReasoning] = useState<string | null>(null);

  // Safety checks for data integrity
  if (!data) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <p className="text-gray-500">Loading analysis results...</p>
        </div>
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 9) return 'text-green-700 bg-green-100 border-green-300';
    if (score >= 7) return 'text-blue-700 bg-blue-100 border-blue-300';
    if (score >= 5) return 'text-yellow-700 bg-yellow-100 border-yellow-300';
    return 'text-red-700 bg-red-100 border-red-300';
  };

  const toggleSection = (section: string) => {
    setActiveSection(activeSection === section ? null : section);
  };

  const toggleReasoning = (category: string) => {
    setShowReasoning(showReasoning === category ? null : category);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">📊 AI Analysis Results</h2>

        <div className="space-y-8">
          {/* Grammar & Expression Feedback */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-6">Grammar & Expression Feedback</h3>
            
            {/* 1. Snapshot and High-Impact Fixes */}
            <div className="mb-6">
              <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-4">
                <h4 className="font-semibold text-blue-900 mb-2">📸 Snapshot</h4>
                <p className="text-blue-800">{data.snapshot || 'Analyzing your response...'}</p>
              </div>
              
              <div className="bg-orange-50 border-l-4 border-orange-400 p-4">
                <h4 className="font-semibold text-orange-900 mb-3">🎯 High-Impact Fixes</h4>
                <ul className="space-y-2">
                  {(data.highImpactFixes || []).map((fix, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-orange-600 font-bold">•</span>
                      <span className="text-orange-800">{fix}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 2. Scores and Evidence */}
            <div className="mb-6">
              <button
                onClick={() => toggleSection('scores')}
                className="flex items-center justify-between w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <h4 className="font-semibold text-gray-900">📈 Scores and Evidence</h4>
                <svg 
                  className={`w-5 h-5 transform transition-transform ${activeSection === 'scores' ? 'rotate-180' : ''}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              {activeSection === 'scores' && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full border-collapse border border-gray-300">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border border-gray-300 px-4 py-2 text-left font-semibold">RUBRIC</th>
                        <th className="border border-gray-300 px-4 py-2 text-center font-semibold">Score</th>
                        <th className="border border-gray-300 px-4 py-2 text-left font-semibold">What I noticed</th>
                        <th className="border border-gray-300 px-4 py-2 text-left font-semibold">Lift to 10</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.rubricScores || []).map((rubric, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="border border-gray-300 px-4 py-2 font-medium">{rubric.rubric}</td>
                          <td className="border border-gray-300 px-4 py-2 text-center">
                            <span className={`px-2 py-1 rounded-full text-sm font-bold ${getScoreColor(rubric.score)}`}>
                              {rubric.score}/10
                            </span>
                          </td>
                          <td className="border border-gray-300 px-4 py-2 text-sm">{rubric.whatINoticed}</td>
                          <td className="border border-gray-300 px-4 py-2 text-sm text-green-700">{rubric.liftTo10}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 3. Guided Edit */}
            <div>
              <button
                onClick={() => toggleSection('guided')}
                className="flex items-center justify-between w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <h4 className="font-semibold text-gray-900">✏️ Guided Edit</h4>
                <svg 
                  className={`w-5 h-5 transform transition-transform ${activeSection === 'guided' ? 'rotate-180' : ''}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              {activeSection === 'guided' && (
                <div className="mt-4 space-y-6">
                  {/* A) Line-by-Line Micro-Edits */}
                  <div>
                    <h5 className="font-medium text-gray-900 mb-3">A) Line-by-Line Micro-Edits</h5>
                    <div className="bg-gray-50 p-4 rounded-lg mb-4">
                      <h6 className="font-medium text-gray-800 mb-2">Your Original Response:</h6>
                      <p className="text-gray-700 italic bg-white p-3 rounded border-l-4 border-gray-300">
                        "{data.originalTranscript || 'Loading transcript...'}"
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-gray-300">
                        <thead>
                          <tr className="bg-blue-100">
                            <th className="border border-gray-300 px-4 py-2 text-left font-semibold">Original sentence</th>
                            <th className="border border-gray-300 px-4 py-2 text-left font-semibold">Micro-edit</th>
                            <th className="border border-gray-300 px-4 py-2 text-left font-semibold">Why</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(data.microEdits || []).map((edit, index) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="border border-gray-300 px-4 py-2 text-red-700 bg-red-50">
                                "{edit.original}"
                              </td>
                              <td className="border border-gray-300 px-4 py-2 text-green-700 bg-green-50">
                                "{edit.microEdit}"
                              </td>
                              <td className="border border-gray-300 px-4 py-2 text-sm text-blue-700">
                                {edit.why}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* B) Refined Version */}
                  <div>
                    <h5 className="font-medium text-gray-900 mb-3">B) Refined, Faithful Version</h5>
                    <div className="bg-green-50 border-l-4 border-green-400 p-4 rounded-lg">
                      <p className="text-green-800 leading-relaxed">
                        "{data.refinedVersion || 'Generating refined version...'}"
                      </p>
                    </div>
                  </div>

                  {/* C) Chunked Rehearsal Script */}
                  <div>
                    <h5 className="font-medium text-gray-900 mb-3">C) Chunked Rehearsal Script</h5>
                    <div className="space-y-4">
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <h6 className="font-semibold text-blue-900 mb-2">🚀 Opening</h6>
                        <p className="text-blue-800">"{data.rehearsalScript?.opening || 'Preparing opening...'}"</p>
                      </div>
                      <div className="bg-purple-50 p-4 rounded-lg">
                        <h6 className="font-semibold text-purple-900 mb-2">📋 Reasons or Activities</h6>
                        <ul className="space-y-2">
                          {(data.rehearsalScript?.reasonsOrActivities || []).map((item, index) => (
                            <li key={index} className="text-purple-800 flex items-start gap-2">
                              <span className="font-bold">{index + 1}.</span>
                              <span>"{item}"</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <h6 className="font-semibold text-green-900 mb-2">🏁 Close</h6>
                        <p className="text-green-800">"{data.rehearsalScript?.close || 'Preparing conclusion...'}"</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CELPIP Assessment */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">CELPIP Speaking Assessment</h3>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-2">
                <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-yellow-800 mb-1">Practice Assessment</p>
                  <p className="text-xs text-yellow-700">
                    This is a practice assessment based on CELPIP Speaking criteria (0-12 scale). 
                    For official scoring, please take the actual CELPIP test.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 mb-6">
              <div className="text-center p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border">
                <div className="text-3xl font-bold text-gray-900 mb-2">
                  {data.celpipAssessment?.overall || '—'}
                </div>
                <div className="text-sm text-gray-600 font-medium">Overall Predicted CELPIP Level</div>
                <div className="text-xs text-gray-500 mt-1">(0-12 Scale)</div>
              </div>
            </div>

            <div className="grid gap-4">
              {Object.entries(data.celpipAssessment || {}).filter(([key]) => key !== 'overall').map(([category, assessment]) => (
                <div key={category} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900 capitalize">
                      {category === 'taskFulfillment' ? 'Task Fulfillment' : 
                       category === 'listenability' ? 'Listenability' : category}
                    </h4>
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${getScoreColor(assessment?.score || 0)}`}>
                        Level {assessment?.score || '—'}
                      </span>
                      <button
                        onClick={() => toggleReasoning(category)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        {showReasoning === category ? 'Hide' : 'Show'} Details
                      </button>
                    </div>
                  </div>
                  
                  {showReasoning === category && (
                    <div className="mt-3 space-y-3">
                      <div className="p-3 bg-blue-50 rounded border-l-4 border-blue-400">
                        <p className="text-sm font-medium text-blue-900 mb-1">What I Noticed:</p>
                        <p className="text-sm text-blue-800">{assessment?.whatINoticed || 'Analyzing...'}</p>
                      </div>
                      <div className="p-3 bg-green-50 rounded border-l-4 border-green-400">
                        <p className="text-sm font-medium text-green-900 mb-1">How to Improve:</p>
                        <p className="text-sm text-green-800">{assessment?.howToImprove || 'Generating suggestions...'}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}