'use client';

import { useAuth } from '@/contexts/AuthContext';
import SignInButton from './SignInButton';

interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export default function AuthGuard({ children, fallback }: AuthGuardProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      fallback || (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
          <div className="max-w-md w-full text-center">
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <div className="mb-8">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                </div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">English Speaking Coach</h1>
                <p className="text-gray-600 mb-6">
                  Practice English speaking daily with AI-powered feedback and personalized coaching.
                </p>
              </div>
              
              <div className="space-y-4">
                <SignInButton className="w-full" />
                
                <div className="text-xs text-gray-500 space-y-2">
                  <p>By signing in, you consent to:</p>
                  <ul className="space-y-1 text-left">
                    <li>• Microphone access for recording practice</li>
                    <li>• Data processing for speech analysis</li>
                    <li>• Secure cloud storage of your progress</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    );
  }

  return <>{children}</>;
}