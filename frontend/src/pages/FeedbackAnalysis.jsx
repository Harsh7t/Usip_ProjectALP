import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FEEDBACK_CONTEXTS, FEEDBACK_TYPE_MAP } from '../config/feedbackContexts.js';
import { parseFeedbackFile, summarizeFeedbackRows } from '../utils/parseFeedbackFile.js';
import {
    analyzeFeedbackWithHuggingFace,
    getConfiguredHfApiKey,
    hasConfiguredEnvHfApiKey,
} from '../services/huggingface.service.js';

const ANALYSIS_TYPES = [
    { id: 'alumni', apiType: 'alumni', title: 'Alumni Feedback', description: 'Program outcomes, campus experience, and career support.' },
    { id: 'course', apiType: 'course', title: 'Course Feedback', description: 'Course content, difficulty, learning outcomes, and assessments.' },
    { id: 'employer', apiType: 'employer', title: 'Employer Feedback', description: 'Graduate skills, employability, and curriculum alignment.' },
    { id: 'exit_survey', apiType: 'exit-survey', title: 'Exit Survey', description: 'Graduating student satisfaction and institutional support.' },
    { id: 'infrastructure', apiType: 'infrastructure', title: 'Infrastructure & Facilities', description: 'Classrooms, labs, library, hostel, and campus facilities.' },
    { id: 'parent', apiType: 'parent', title: 'Parent Feedback', description: 'Academics, safety, communication, and student welfare.' },
    { id: 'teacher_course', apiType: 'teacher-course', title: "Teacher's Course Feedback", description: 'Faculty views on course design, syllabus, and resources.' },
];

const MarkdownReport = ({ content }) => (
    <div className="prose max-w-none text-gray-800">
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
                h1: ({ ...props }) => <h2 className="mb-4 mt-8 first:mt-0" {...props} />,
                h2: ({ ...props }) => <h3 className="mb-3 mt-8 border-b border-ink/60 pb-2 text-xl font-medium" {...props} />,
                h3: ({ ...props }) => <h4 className="mb-2 mt-6 font-medium" {...props} />,
                p: ({ ...props }) => <p className="mb-4 text-gray-700 text-base leading-relaxed" {...props} />,
                ul: ({ ...props }) => <ul className="list-disc pl-6 mb-6 space-y-2 text-gray-700" {...props} />,
                ol: ({ ...props }) => <ol className="list-decimal pl-6 mb-6 space-y-2 text-gray-700" {...props} />,
                table: ({ ...props }) => (
                    <div className="my-6 overflow-x-auto">
                        <table className="at-table" {...props} />
                    </div>
                ),
            }}
        >
            {content}
        </ReactMarkdown>
    </div>
);

export default function FeedbackAnalysis() {
    const navigate = useNavigate();
    const [selectedType, setSelectedType] = useState(null);
    const [file, setFile] = useState(null);
    const [rowCount, setRowCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [progressMessage, setProgressMessage] = useState('');
    const [analysisResult, setAnalysisResult] = useState(null);

    const selectedConfig = ANALYSIS_TYPES.find((t) => t.id === selectedType);
    const hasEnvKey = hasConfiguredEnvHfApiKey();

    const handleFileChange = async (e) => {
        const nextFile = e.target.files?.[0];
        setFile(nextFile || null);
        setRowCount(0);
        setAnalysisResult(null);

        if (nextFile) {
            try {
                const rows = await parseFeedbackFile(nextFile);
                setRowCount(rows.length);
            } catch (error) {
                setRowCount(0);
                toast.error(error.message || 'Could not read the selected file');
            }
        }
    };

    const handleAnalyze = async () => {
        if (!file || !selectedConfig) {
            toast.error('Please select a form type and upload a file first');
            return;
        }

        const key = getConfiguredHfApiKey();
        if (!key) {
            toast.error('Add VITE_HUGGINGFACE_API_KEY to frontend/.env and restart the dev server');
            return;
        }

        const contextKey = FEEDBACK_TYPE_MAP[selectedConfig.apiType];
        const context = FEEDBACK_CONTEXTS[contextKey];
        if (!context) {
            toast.error('Unknown feedback type');
            return;
        }

        setLoading(true);
        setAnalysisResult(null);
        setProgressMessage('Parsing spreadsheet...');

        try {
            const rows = await parseFeedbackFile(file);
            setRowCount(rows.length);
            setProgressMessage('Building anonymized feedback summary...');
            const dataString = summarizeFeedbackRows(rows);

            const analysis = await analyzeFeedbackWithHuggingFace({
                apiKey: key,
                context,
                dataString,
                onProgress: setProgressMessage,
            });

            setAnalysisResult(analysis);
            toast.success('Analysis completed successfully');
        } catch (error) {
            console.error('Analysis failed:', error);
            toast.error(error.message || 'Failed to analyze feedback. Please try again.');
        } finally {
            setLoading(false);
            setProgressMessage('');
        }
    };

    const resetSelection = () => {
        setSelectedType(null);
        setFile(null);
        setRowCount(0);
        setAnalysisResult(null);
    };

    return (
        <div className="min-h-screen px-5 py-6 md:px-10">
            <div className="mx-auto max-w-5xl">
                <header className="mb-10">
                    <div className="flex items-center gap-4 border-b border-ink/20 pb-4">
                        <img src="/dtu_seal.png" alt="Delhi Technological University" className="h-12 w-12" />
                        <button type="button" onClick={() => (selectedType ? resetSelection() : navigate('/'))} className="at-link text-sm">
                            {selectedType ? 'Change form type' : 'Home'}
                        </button>
                    </div>
                    <h1 className="mt-8">{selectedConfig ? selectedConfig.title : 'Feedback Analysis'}</h1>
                    <p className="mt-2 max-w-[65ch] text-ink/80">
                        {selectedConfig
                            ? 'Upload the responses as an Excel or CSV file to get a written summary.'
                            : 'Choose the kind of feedback you want to summarise.'}
                    </p>
                </header>

                {!selectedType ? (
                    <ul className="grid gap-x-10 border-t border-ink/20 md:grid-cols-2">
                        {ANALYSIS_TYPES.map((type) => (
                            <li key={type.id} className="border-b border-ink/20">
                                <button type="button" onClick={() => setSelectedType(type.id)} className="group h-full w-full cursor-pointer py-5 text-left">
                                    <span className="block text-xl font-medium transition-colors duration-200 group-hover:text-oxblood">{type.title}</span>
                                    <span className="mt-1 block text-ink/80">{type.description}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="space-y-8">
                        {!hasEnvKey && (
                            <div className="border-l-2 border-status-warn py-1 pl-4 text-sm">
                                <p className="font-medium">Analysis is not set up yet</p>
                                <p className="mt-1 text-ink/80">
                                    Add <code>VITE_HUGGINGFACE_API_KEY=hf_...</code> to <code>frontend/.env</code>, then restart the dev server.
                                </p>
                            </div>
                        )}

                        <section className="at-sheet p-5 sm:p-8">
                            <h2>Upload Data</h2>
                            <div className="relative mt-5 rounded-xl border border-dashed border-ink/60 px-6 py-12 text-center transition-colors duration-200 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink hover:bg-ink/4">
                                <input
                                    type="file"
                                    aria-label="Excel or CSV file with the responses"
                                    accept=".xlsx,.xls,.csv"
                                    onChange={handleFileChange}
                                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                />
                                <p className="break-words text-lg font-medium">{file ? file.name : 'Drop an Excel or CSV file here, or click to choose one'}</p>
                                <p className="mt-1 text-sm text-ink/75">
                                    {rowCount > 0 ? `${rowCount} rows found` : 'Files ending in .xlsx, .xls or .csv'}
                                </p>
                            </div>

                            {progressMessage && <p role="status" className="mt-4 text-sm font-medium">{progressMessage}</p>}

                            <button type="button" onClick={handleAnalyze} disabled={!file || loading || !hasEnvKey} className="at-btn at-btn-primary mt-6">
                                {loading ? 'Analysing…' : 'Run analysis'}
                            </button>

                            <p className="mt-6 max-w-[70ch] text-sm text-ink/80">
                                Use clear column headings. The file stays in your browser; only an anonymised summary is sent to Hugging Face.
                            </p>
                        </section>

                        {analysisResult && (
                            <section className="at-sheet p-5 sm:p-8">
                                <h2 className="border-b border-ink/60 pb-4">Analysis Report</h2>
                                <div className="mt-6">
                                    <MarkdownReport content={analysisResult} />
                                </div>
                            </section>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
