'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import RecordingComponent from '../recording/RecordingComponent';

export default function TodayView() {
  const { user } = useAuth();
  const [todayCompleted, setTodayCompleted] = useState(false);
  const [streak, setStreak] = useState(0);
  const [todayTopic, setTodayTopic] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkTodayStatus = async () => {
      if (!user) return;
      
      try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const todayTopics = [
          "Describe your ideal weekend plans and explain why these activities appeal to you.",
          "Talk about a recent experience with technology and how it affected your daily routine.",
          "Explain your opinion about working from home versus working in an office.",
          "Describe a skill you would like to learn and discuss why it interests you.",
          "Talk about a memorable meal you've had and what made it special.",
          "Discuss the importance of exercise in daily life and your personal approach to staying active.",
          "Describe a place you would like to visit and explain what attracts you to it."
        ];
        
        const dayOfWeek = today.getDay();
        const topic = todayTopics[dayOfWeek];
        setTodayTopic(topic);
        
        setStreak(5);
        setTodayCompleted(false);
        
      } catch (error) {
        console.error('Error checking today status:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    checkTodayStatus();
  }, [user]);

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {todayCompleted ? "Great job today! 🎉" : "Today's Practice"}
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {todayCompleted 
                ? "You've completed today's speaking practice"
                : "Record yourself speaking for 1-2 minutes"
              }
            </p>
          </div>
          
          <div className="text-right">
            <div className="flex items-center gap-2 text-orange-600 bg-orange-50 px-3 py-1 rounded-full">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
              <span className="text-sm font-semibold">{streak} day streak</span>
            </div>
          </div>
        </div>

        {!todayCompleted && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6">
            <h3 className="font-semibold text-blue-900 mb-2">Today's Topic</h3>
            <p className="text-blue-800 leading-relaxed">{todayTopic}</p>
          </div>
        )}

        {todayCompleted ? (
          <div className="bg-green-50 border border-green-100 rounded-xl p-6 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-green-900 mb-2">Practice Complete!</h3>
            <p className="text-green-700">
              Come back tomorrow for your next speaking practice session.
            </p>
          </div>
        ) : (
          <RecordingComponent 
            topic={todayTopic}
            onComplete={() => setTodayCompleted(true)}
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">7</p>
              <p className="text-sm text-gray-600">This Week</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">42</p>
              <p className="text-sm text-gray-600">Total Sessions</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Tips</h3>
        <div className="space-y-3">
          <div className="flex gap-3">
            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-600 text-sm font-semibold">1</span>
            </div>
            <p className="text-gray-700 text-sm">Speak naturally and don't worry about perfect grammar</p>
          </div>
          <div className="flex gap-3">
            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-600 text-sm font-semibold">2</span>
            </div>
            <p className="text-gray-700 text-sm">Take your time to organize your thoughts before speaking</p>
          </div>
          <div className="flex gap-3">
            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-blue-600 text-sm font-semibold">3</span>
            </div>
            <p className="text-gray-700 text-sm">Practice in a quiet environment for best results</p>
          </div>
        </div>
      </div>
    </div>
  );
}