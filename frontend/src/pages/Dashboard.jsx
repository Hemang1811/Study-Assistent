import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  BookOpen,
  Plus,
  Trash2,
  Send,
  FileQuestion,
  LogOut,
  Sparkles,
  Bot,
  User as UserIcon,
  Cpu,
  AlertTriangle,
  FolderKanban,
  X,
} from 'lucide-react';
import api from '../api/client';
import QuizModal from '../components/QuizModal';

export default function Dashboard({ user, onLogout }) {
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [messages, setMessages] = useState([]);
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  // New Workspace Modal state
  const [showNewModal, setShowNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newMode, setNewMode] = useState('STUDY');
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);

  // PDF Quiz Modal state
  const [showQuizModal, setShowQuizModal] = useState(false);

  const chatEndRef = useRef(null);

  // Load user's workspaces on mount
  useEffect(() => {
    fetchWorkspaces();
  }, []);

  // Load message history whenever activeWorkspace changes
  useEffect(() => {
    if (activeWorkspace?.id) {
      fetchHistory(activeWorkspace.id);
    } else {
      setMessages([]);
    }
  }, [activeWorkspace?.id]);

  // Auto-scroll to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const fetchWorkspaces = async () => {
    try {
      const { data } = await api.get('/workspaces');
      setWorkspaces(data);
      if (data.length > 0 && !activeWorkspace) {
        setActiveWorkspace(data[0]);
      }
    } catch (err) {
      setErrorBanner('Failed to load workspaces.');
    }
  };

  const fetchHistory = async (workspaceId) => {
    setLoadingHistory(true);
    setErrorBanner('');
    try {
      const { data } = await api.get(`/chat/${workspaceId}/history`);
      setMessages(data);
    } catch (err) {
      setErrorBanner('Failed to load conversation history.');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setCreatingWorkspace(true);
    try {
      const { data } = await api.post('/workspaces', {
        title: newTitle.trim(),
        topic: newTopic.trim() || newTitle.trim(),
        mode: newMode,
      });

      setWorkspaces((prev) => [data, ...prev]);
      setActiveWorkspace(data);
      setShowNewModal(false);
      setNewTitle('');
      setNewTopic('');
      setNewMode('STUDY');
    } catch (err) {
      setErrorBanner(err.response?.data?.error || 'Could not create workspace.');
    } finally {
      setCreatingWorkspace(false);
    }
  };

  const handleDeleteWorkspace = async (e, id) => {
    e.stopPropagation();
    try {
      await api.delete(`/workspaces/${id}`);
      const remaining = workspaces.filter((w) => w.id !== id);
      setWorkspaces(remaining);
      if (activeWorkspace?.id === id) {
        setActiveWorkspace(remaining[0] || null);
      }
    } catch (err) {
      setErrorBanner('Failed to delete workspace.');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || !activeWorkspace || sending) return;

    const userText = prompt.trim();
    setPrompt('');
    setErrorBanner('');
    setSending(true);

    // Optimistically render user's message immediately
    const optimisticUserMsg = {
      id: `temp-${Date.now()}`,
      senderType: 'USER',
      content: userText,
      tokensUsed: 0,
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const { data: modelReply } = await api.post(`/chat/${activeWorkspace.id}`, {
        message: userText,
      });
      setMessages((prev) => [...prev, modelReply]);
    } catch (err) {
      setErrorBanner(
        err.friendlyMessage ||
          err.response?.data?.error ||
          'Failed to get response from Gemini.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="h-screen bg-slate-950 text-slate-100 flex overflow-hidden">
      {/* LEFT SIDEBAR */}
      <aside className="w-72 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
        {/* Brand */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-white flex items-center gap-1">
                Study/Interview Assisant <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              </h1>
              <span className="text-[11px] text-slate-400">Multi-Tenant Assistant</span>
            </div>
          </div>
        </div>

        {/* New Workspace Button */}
        <div className="p-3">
          <button
            onClick={() => setShowNewModal(true)}
            className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Workspace
          </button>
        </div>

        {/* Workspace List */}
        <div className="flex-1 overflow-y-auto px-3 space-y-1">
          <p className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Your Workspaces ({workspaces.length})
          </p>

          {workspaces.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-slate-500">
              No workspaces yet. Create one to start studying or practicing interviews!
            </div>
          ) : (
            workspaces.map((ws) => {
              const isSelected = activeWorkspace?.id === ws.id;
              return (
                <div
                  key={ws.id}
                  onClick={() => setActiveWorkspace(ws)}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm cursor-pointer transition ${
                    isSelected
                      ? 'bg-indigo-600/20 border border-indigo-500/40 text-white'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FolderKanban
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-indigo-400' : 'text-slate-500'
                      }`}
                    />
                    <span className="truncate font-medium">{ws.title}</span>
                  </div>
                  <button
                    onClick={(e) => handleDeleteWorkspace(e, ws.id)}
                    title="Delete workspace"
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* User Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-900/80 space-y-2">
          <div className="flex items-center justify-between px-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-200 truncate">{user.email}</p>
              <span className="inline-block mt-0.5 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                {user.rateLimitTier} TIER
              </span>
            </div>
            <button
              onClick={onLogout}
              title="Sign Out"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CHAT PANEL */}
      <main className="flex-1 flex flex-col min-w-0 bg-slate-950">
        {/* Top Bar */}
        <header className="h-16 px-6 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white truncate">
              {activeWorkspace ? activeWorkspace.title : 'Select or Create a Workspace'}
            </h2>
            {activeWorkspace && (
              <p className="text-xs text-slate-400 truncate max-w-xl">
                {activeWorkspace.systemPrompt}
              </p>
            )}
          </div>

          <button
            onClick={() => setShowQuizModal(true)}
            className="px-4 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold rounded-xl transition flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <FileQuestion className="w-4 h-4" />
            Generate PDF Quiz
          </button>
        </header>

        {/* Rate Limit / Error Alert */}
        {errorBanner && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button onClick={() => setErrorBanner('')} className="hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!activeWorkspace ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
              <div className="p-4 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-semibold text-white">Welcome to Study/Interview Assisant </h3>
              <p className="text-sm text-slate-400">
                Create a dedicated workspace in the sidebar for any subject or technical interview topic, or upload a PDF to test yourself with an AI-generated quiz.
              </p>
            </div>
          ) : loadingHistory ? (
            <div className="text-center text-sm text-slate-500 py-12">
              Loading workspace memory...
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-2">
              <p className="text-sm font-medium text-slate-300">
                Workspace "{activeWorkspace.title}" is ready!
              </p>
              <p className="text-xs text-slate-500">
                Ask a concept question, paste code to review, or start your mock interview below.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.senderType === 'USER';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-4xl ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-800 border border-slate-700 text-indigo-400'
                    }`}
                  >
                    {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-200 flex-1 overflow-x-auto'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <div className="space-y-2">
                        <div className="prose prose-invert prose-sm max-w-none prose-pre:bg-slate-950 prose-pre:border prose-pre:border-slate-800">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                        {msg.tokensUsed > 0 && (
                          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-end gap-1 text-[11px] text-slate-500">
                            <Cpu className="w-3 h-3" />
                            <span>{msg.tokensUsed} tokens</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex gap-3 max-w-4xl">
              <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 text-indigo-400 flex items-center justify-center">
                <Bot className="w-4 h-4 animate-pulse" />
              </div>
              <div className="rounded-2xl px-4 py-3 bg-slate-900 border border-slate-800 text-xs text-slate-400">
                Gemini is thinking...
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Box */}
        <form
          onSubmit={handleSendMessage}
          className="p-4 border-t border-slate-800 bg-slate-900/40 shrink-0"
        >
          <div className="max-w-4xl mx-auto flex gap-3">
            <input
              type="text"
              disabled={!activeWorkspace || sending}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                activeWorkspace
                  ? `Message ${activeWorkspace.title}...`
                  : 'Create a workspace on the left to start chatting...'
              }
              className="flex-1 px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!activeWorkspace || sending || !prompt.trim()}
              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-medium rounded-xl transition flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </div>
        </form>
      </main>

      {/* NEW WORKSPACE MODAL */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Create New Workspace</h3>
              <button
                onClick={() => setShowNewModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Workspace Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., System Design Prep"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Focus Topic
                </label>
                <input
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="e.g., Distributed Caching, Load Balancing & Sharding"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  AI Persona Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewMode('STUDY')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      newMode === 'STUDY'
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Study Tutor
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewMode('INTERVIEW')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      newMode === 'INTERVIEW'
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Technical Interviewer
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingWorkspace}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition cursor-pointer"
              >
                {creatingWorkspace ? 'Creating...' : 'Create Workspace'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PDF QUIZ MODAL */}
      <QuizModal isOpen={showQuizModal} onClose={() => setShowQuizModal(false)} />
    </div>
  );
}