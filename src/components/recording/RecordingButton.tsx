'use client';

interface RecordingButtonProps {
  isRecording: boolean;
  isPaused?: boolean;
  onStart: () => void;
  onStop: () => void;
  onPause?: () => void;
  onResume?: () => void;
  duration: number;
  formatDuration: (ms: number) => string;
}

export default function RecordingButton({
  isRecording,
  isPaused = false,
  onStart,
  onStop,
  onPause,
  onResume,
  duration,
  formatDuration,
}: RecordingButtonProps) {
  const handleMainAction = () => {
    if (!isRecording) {
      onStart();
    } else {
      onStop();
    }
  };

  const handlePauseResume = () => {
    if (isPaused) {
      onResume?.();
    } else {
      onPause?.();
    }
  };

  return (
    <div className="flex items-center justify-center gap-4">
      {isRecording && onPause && onResume && (
        <button
          onClick={handlePauseResume}
          className="w-12 h-12 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors"
          aria-label={isPaused ? "Resume recording" : "Pause recording"}
        >
          {isPaused ? (
            <svg className="w-6 h-6 text-gray-700 ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h1m4 0h1M7 7h10a2 2 0 012 2v6a2 2 0 01-2 2H7a2 2 0 01-2-2V9a2 2 0 012-2z" />
            </svg>
          ) : (
            <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
        </button>
      )}

      <button
        onClick={handleMainAction}
        className={`
          w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg
          ${isRecording
            ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-200'
            : 'bg-blue-500 hover:bg-blue-600 text-white shadow-blue-200'
          }
        `}
        aria-label={isRecording ? "Stop recording" : "Start recording"}
      >
        {isRecording ? (
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10h6v4H9z" />
          </svg>
        ) : (
          <svg className="w-8 h-8 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
        )}
      </button>

      {isRecording && (
        <div className="min-w-[60px] text-center">
          <div className="text-sm font-mono text-gray-600">
            {formatDuration(duration)}
          </div>
          {isPaused && (
            <div className="text-xs text-yellow-600 font-medium">PAUSED</div>
          )}
        </div>
      )}
    </div>
  );
}