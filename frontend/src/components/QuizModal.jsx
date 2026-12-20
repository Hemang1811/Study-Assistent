import { useState } from 'react';
import {
  X,
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  XCircle,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import api from '../api/client';

export default function QuizModal({ isOpen, onClose }) {
  const [file, setFile] = useState(null);
  const [numQuestions, setNumQuestions] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quizData, setQuizData] = useState(null); // { fileName, questions }
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { [qIndex]: optionIndex }
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF file first.');
      return;
    }

    setLoading(true);
    setError('');
    setQuizData(null);
    setSelectedAnswers({});
    setSubmitted(false);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('numQuestions', numQuestions);

      const { data } = await api.post('/documents/quiz', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setQuizData(data);
    } catch (err) {
      setError(
        err.friendlyMessage ||
          err.response?.data?.message ||
          err.response?.data?.error ||
          'Failed to generate quiz from PDF. Ensure the file has selectable text.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (qIdx, optIdx) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  const calculateScore = () => {
    if (!quizData?.questions) return 0;
    return quizData.questions.reduce((acc, q, idx) => {
      return acc + (selectedAnswers[idx] === q.correctAnswerIndex ? 1 : 0);
    }, 0);
  };

  const resetQuiz = () => {
    setSelectedAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">PDF Study Quiz Generator</h2>
              <p className="text-xs text-slate-400">
                Upload lecture notes or a resume to generate structured MCQs via Gemini
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Upload Controls */}
          <form onSubmit={handleGenerate} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <label className="flex-1 flex items-center gap-3 px-4 py-3 rounded-xl border border-dashed border-slate-700 hover:border-indigo-500 bg-slate-900/60 cursor-pointer transition">
                <Upload className="w-5 h-5 text-indigo-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-200 truncate">
                    {file ? file.name : 'Choose a PDF file (max 10MB)'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {file ? `${(file.size / 1024).toFixed(1)} KB` : 'Click to browse your device'}
                  </p>
                </div>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <div className="flex items-center gap-2">
                <select
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  className="px-3 py-3 bg-slate-900 border border-slate-700 rounded-xl text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                  <option value={15}>15 Questions</option>
                </select>

                <button
                  type="submit"
                  disabled={loading || !file}
                  className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {loading ? 'Generating...' : 'Generate Quiz'}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </form>

          {/* Quiz Questions */}
          {quizData?.questions && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-300">
                  Generated <span className="font-semibold text-white">{quizData.questions.length}</span> questions from{' '}
                  <span className="text-indigo-400 font-medium">{quizData.fileName}</span>
                </p>
                {submitted && (
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                      Score: {calculateScore()} / {quizData.questions.length}
                    </span>
                    <button
                      onClick={resetQuiz}
                      className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Retry
                    </button>
                  </div>
                )}
              </div>

              {quizData.questions.map((q, qIdx) => (
                <div key={qIdx} className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3">
                  <p className="text-sm font-medium text-white">
                    <span className="text-indigo-400 mr-2">Q{qIdx + 1}.</span>
                    {q.question}
                  </p>

                  <div className="space-y-2">
                    {q.options.map((option, optIdx) => {
                      const isSelected = selectedAnswers[qIdx] === optIdx;
                      const isCorrect = q.correctAnswerIndex === optIdx;

                      let btnStyle =
                        'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700';

                      if (!submitted && isSelected) {
                        btnStyle = 'border-indigo-500 bg-indigo-600/20 text-white';
                      } else if (submitted && isCorrect) {
                        btnStyle = 'border-emerald-500 bg-emerald-500/15 text-emerald-200';
                      } else if (submitted && isSelected && !isCorrect) {
                        btnStyle = 'border-rose-500 bg-rose-500/15 text-rose-200';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleSelectOption(qIdx, optIdx)}
                          className={`w-full text-left px-4 py-2.5 rounded-lg border text-sm transition flex items-center justify-between gap-2 cursor-pointer ${btnStyle}`}
                        >
                          <span>
                            <strong className="mr-2 text-xs opacity-75">
                              {String.fromCharCode(65 + optIdx)}.
                            </strong>
                            {option}
                          </span>
                          {submitted && isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}
                          {submitted && isSelected && !isCorrect && (
                            <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div className="mt-2 p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300">
                      <span className="font-semibold text-indigo-400">Explanation: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              ))}

              {!submitted && (
                <button
                  type="button"
                  onClick={() => setSubmitted(true)}
                  disabled={Object.keys(selectedAnswers).length < quizData.questions.length}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-medium text-sm rounded-xl transition cursor-pointer"
                >
                  Submit Quiz ({Object.keys(selectedAnswers).length}/{quizData.questions.length} Answered)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}