
import React, { useState, useCallback } from 'react';
import { TestState, SpeedTestResults } from './types';
import { measurePing, measureDownloadSpeed, measureUploadSpeed } from './services/speedTestService';
import { PingIcon, DownloadIcon, UploadIcon } from './components/icons';

const App: React.FC = () => {
    const [testState, setTestState] = useState<TestState>(TestState.IDLE);
    const [results, setResults] = useState<SpeedTestResults>({ ping: null, download: null, upload: null });
    const [error, setError] = useState<string | null>(null);
    const [progress, setProgress] = useState(0);

    const isTesting = testState !== TestState.IDLE && testState !== TestState.FINISHED && testState !== TestState.ERROR;

    const handleStartTest = useCallback(async () => {
        setTestState(TestState.TESTING_PING);
        setResults({ ping: null, download: null, upload: null });
        setError(null);
        setProgress(0);

        try {
            const ping = await measurePing();
            setResults(prev => ({ ...prev, ping }));

            setTestState(TestState.TESTING_DOWNLOAD);
            setProgress(0);
            const download = await measureDownloadSpeed(setProgress);
            setResults(prev => ({ ...prev, download }));

            setTestState(TestState.TESTING_UPLOAD);
            setProgress(0);
            const upload = await measureUploadSpeed(setProgress);
            setResults(prev => ({ ...prev, upload }));

            setTestState(TestState.FINISHED);
            setProgress(0);

        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred. Please check your internet connection.');
            setTestState(TestState.ERROR);
        }
    }, []);

    const getStatusText = () => {
        switch (testState) {
            case TestState.TESTING_PING:
                return 'Testing Ping...';
            case TestState.TESTING_DOWNLOAD:
                return 'Testing Download...';
            case TestState.TESTING_UPLOAD:
                return 'Testing Upload...';
            default:
                return '';
        }
    };
    
    const ResultCard: React.FC<{ icon: React.ReactNode; label: string; value: number | null; unit: string; state: TestState; testingState: TestState; }> = ({ icon, label, value, unit, state, testingState }) => {
        const isActive = state === testingState;
        return (
            <div className={`flex flex-col items-center justify-center p-4 rounded-lg transition-all duration-300 ${isActive ? 'bg-indigo-100 dark:bg-indigo-900/50 scale-105' : 'bg-slate-100 dark:bg-slate-800'}`}>
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    {icon}
                    <span>{label}</span>
                </div>
                {value !== null ? (
                    <p className="text-3xl font-bold text-slate-800 dark:text-slate-100 mt-2">
                        {value} <span className="text-xl font-medium text-slate-500 dark:text-slate-400">{unit}</span>
                    </p>
                ) : (
                    <p className="text-3xl font-bold text-slate-400 dark:text-slate-500 mt-2">--</p>
                )}
            </div>
        );
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 font-sans">
            <div className="w-full max-w-lg mx-auto bg-white dark:bg-slate-800/50 rounded-2xl shadow-lg p-6 md:p-8 space-y-6">
                <h1 className="text-2xl font-bold text-center text-slate-800 dark:text-slate-100">Internet Speed Test</h1>
                
                <div className="grid grid-cols-3 gap-4">
                    <ResultCard icon={<PingIcon />} label="Ping" value={results.ping} unit="ms" state={testState} testingState={TestState.TESTING_PING} />
                    <ResultCard icon={<DownloadIcon />} label="Download" value={results.download} unit="Mbps" state={testState} testingState={TestState.TESTING_DOWNLOAD} />
                    <ResultCard icon={<UploadIcon />} label="Upload" value={results.upload} unit="Mbps" state={testState} testingState={TestState.TESTING_UPLOAD} />
                </div>

                <div className="h-10 flex items-center justify-center">
                    {isTesting ? (
                        <div className="w-full space-y-2">
                             <p className="text-center text-indigo-600 dark:text-indigo-400">{getStatusText()}</p>
                             <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
                                 <div className="bg-indigo-600 h-2.5 rounded-full" style={{ width: `${progress}%`, transition: 'width 0.2s linear' }}></div>
                             </div>
                        </div>
                    ) : (
                        <button
                            onClick={handleStartTest}
                            disabled={isTesting}
                            className="w-48 px-6 py-3 font-semibold text-white bg-indigo-600 rounded-lg shadow-md hover:bg-indigo-700 disabled:bg-slate-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-300"
                        >
                            {testState === TestState.FINISHED || testState === TestState.ERROR ? 'Test Again' : 'Start Test'}
                        </button>
                    )}
                </div>
                
                {error && (
                    <div className="text-center bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 p-3 rounded-lg">
                       {error}
                    </div>
                )}
            </div>
        </div>
    );
};

export default App;
