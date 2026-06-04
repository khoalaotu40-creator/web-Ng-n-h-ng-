import React, { useState, useMemo, useEffect } from 'react';
import { parseQuestions } from './utils';
import { RAW_TEXT } from './rawText';
import { ChevronRight, Menu, BookOpen, Activity, FileText, Trophy, Send, X } from 'lucide-react';

export default function App() {
  const chapters = useMemo(() => parseQuestions(RAW_TEXT), []);
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch('/api/scores');
      if (res.ok) {
        const data = await res.json();
        setLeaderboard(data);
      }
    } catch (e) {
      console.error('Failed to fetch leaderboard');
    }
  };

  const submitScore = async () => {
    if (!playerName.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: playerName,
          correct: correctCount,
          total: totalQuestions
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setLeaderboard(data);
        setSubmitted(true);
        setShowLeaderboard(true);
      }
    } catch (e) {
      console.error('Failed to submit score');
    } finally {
      setSubmitting(false);
    }
  };

  const activeChapter = chapters[activeChapterIndex];

  const handleAnswerSelect = (qHash: string, label: string) => {
    setAnswers(prev => ({ ...prev, [qHash]: label }));
  };

  const totalQuestions = useMemo(() => chapters.reduce((acc, c) => acc + c.questions.length, 0), [chapters]);
  const answeredCount = Object.keys(answers).length;

  const correctCount = useMemo(() => {
    let count = 0;
    chapters.forEach(c => {
      c.questions.forEach(q => {
        const userAnswer = answers[q.hash];
        if (userAnswer) {
          const correctOpt = q.options.find(o => o.isCorrect);
          if (correctOpt && correctOpt.label === userAnswer) count++;
        }
      });
    });
    return count;
  }, [answers, chapters]);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans flex flex-col md:flex-row">
      <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-neutral-200 sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-indigo-600" />
          <h1 className="font-display font-semibold text-lg text-neutral-900 tracking-tight">Ôn Tập</h1>
        </div>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 -mr-2 text-neutral-600 hover:text-neutral-900">
          <Menu className="w-6 h-6" />
        </button>
      </div>

      <div className={`fixed inset-0 bg-neutral-900/50 z-20 md:hidden transition-opacity duration-300 ${sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`fixed inset-y-0 left-0 z-30 w-72 bg-white border-r border-neutral-200 flex flex-col transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:flex-shrink-0 ${sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
        <div className="p-6 hidden md:block">
          <div className="flex items-center gap-2 mb-2">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            <h1 className="font-display font-bold text-xl text-neutral-900 tracking-tight">Ngân Hàng Câu Hỏi</h1>
          </div>
          <p className="text-sm text-neutral-500">Hệ thống ôn tập trắc nghiệm</p>
        </div>

        <div className="px-4 pb-6 pt-6 md:pt-0 flex-1 overflow-y-auto">
          <div className="mb-4 px-2 flex items-center justify-between text-xs font-semibold text-neutral-400 uppercase tracking-wider">
            <span>Danh mục ({chapters.length})</span>
          </div>
          <nav className="space-y-1">
            {chapters.map((chapter, idx) => {
              const isActive = activeChapterIndex === idx;
              const chapterAnswered = chapter.questions.filter(q => answers[q.hash]).length;
              const chapterProgress = chapter.questions.length > 0 ? Math.round((chapterAnswered / chapter.questions.length) * 100) : 0;
              
              return (
                <button
                  key={idx}
                  onClick={() => { setActiveChapterIndex(idx); setSidebarOpen(false); window.scrollTo(0, 0); }}
                  className={`w-full text-left px-3 py-3 rounded-xl transition-colors flex flex-col gap-2 ${isActive ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-neutral-100 text-neutral-700'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-medium text-sm leading-snug line-clamp-2 pr-2">
                      {chapter.title}
                    </span>
                    {isActive && <ChevronRight className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-1.5 flex-1 bg-neutral-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all ${chapterProgress === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                        style={{ width: `${chapterProgress}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-neutral-500">{chapterAnswered}/{chapter.questions.length}</span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 h-screen md:h-auto md:overflow-visible">
        <header className="bg-white border-b border-neutral-200 p-6 md:px-10 sticky top-0 z-10 shadow-sm md:shadow-none">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-sm font-medium text-indigo-600 mb-1">Chương đang chọn</h2>
              <h1 className="font-display text-2xl font-bold text-neutral-900 leading-tight">
                {activeChapter ? activeChapter.title : 'Chọn chương để bắt đầu'}
              </h1>
            </div>
            <div className="flex items-center gap-4 text-sm font-medium flex-wrap">
              <button 
                onClick={() => setShowLeaderboard(true)}
                className="px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors flex items-center gap-2"
              >
                <Trophy className="w-4 h-4" />
                <span>Bảng xếp hạng</span>
              </button>
              <div className="px-3 py-1.5 rounded-full bg-neutral-100 text-neutral-600 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span>{activeChapter?.questions.length || 0} Câu</span>
              </div>
              <div className="px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 flex items-center gap-2">
                <Activity className="w-4 h-4" />
                <span>Tiến độ: {answeredCount}/{totalQuestions} • Đúng: {correctCount}</span>
              </div>
            </div>
          </div>

          {answeredCount > 0 && !submitted && (
            <div className="max-w-4xl mx-auto mt-4 pt-4 border-t border-neutral-100 flex items-center gap-3">
              <input 
                type="text" 
                placeholder="Nhập tên của bạn..." 
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="flex-1 max-w-sm px-4 py-2 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              <button 
                onClick={submitScore}
                disabled={!playerName.trim() || submitting}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
              >
                {submitting ? 'Đang lưu...' : 'Lưu điểm số'}
                <Send className="w-4 h-4" />
              </button>
            </div>
          )}
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-10 no-scrollbar">
          <div className="max-w-4xl mx-auto space-y-6 md:space-y-8 pb-10">
            {activeChapter?.questions.map((q) => (
              <div key={q.hash} className="bg-white border border-neutral-200 rounded-2xl p-5 md:p-8 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-indigo-50 text-indigo-700 rounded-full flex items-center justify-center font-display font-bold text-lg">
                    {q.id}
                  </div>
                  <div className="flex-1 pt-1">
                    <p className="font-medium text-lg text-neutral-900 leading-relaxed mb-6">
                      {q.text}
                    </p>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      {q.options.map((opt, oIndex) => {
                        const isSelected = answers[q.hash] === opt.label;
                        const hasAnswered = !!answers[q.hash];
                        const showCorrect = hasAnswered && opt.isCorrect;
                        const showWrong = hasAnswered && isSelected && !opt.isCorrect;

                        let borderClass = 'border-neutral-100 hover:border-neutral-200 hover:bg-neutral-50';
                        let markerClass = 'border-neutral-300 text-transparent group-hover:border-neutral-400';
                        let textClass = 'text-neutral-700';

                        if (showCorrect) {
                          borderClass = 'border-emerald-500 bg-emerald-50 shadow-sm';
                          markerClass = 'border-emerald-500 bg-emerald-500 text-white';
                          textClass = 'text-emerald-900 font-medium';
                        } else if (showWrong) {
                          borderClass = 'border-rose-500 bg-rose-50 shadow-sm';
                          markerClass = 'border-rose-500 bg-rose-500 text-white';
                          textClass = 'text-rose-900 font-medium';
                        } else if (hasAnswered && !isSelected && !opt.isCorrect) {
                          borderClass = 'border-neutral-100 opacity-60';
                          markerClass = 'border-neutral-200 text-transparent';
                          textClass = 'text-neutral-500';
                        }

                        return (
                          <button
                            key={oIndex}
                            onClick={() => !hasAnswered && handleAnswerSelect(q.hash, opt.label)}
                            disabled={hasAnswered}
                            className={`flex items-start text-left p-4 rounded-xl border-2 transition-all group ${borderClass} ${hasAnswered ? 'cursor-default' : 'cursor-pointer'}`}
                          >
                            <div className={`w-6 h-6 flex-shrink-0 flex items-center justify-center rounded-full border mr-3 transition-colors mt-0.5 ${markerClass}`}>
                              <span className="text-xs font-bold font-display">{opt.label}</span>
                            </div>
                            <span className={`flex-1 text-sm leading-relaxed ${textClass}`}>
                              {opt.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {(!activeChapter || activeChapter.questions.length === 0) && (
              <div className="text-center py-20 h-full flex flex-col items-center justify-center">
                <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4 text-neutral-400">
                  <FileText className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-medium text-neutral-900">Không có câu hỏi</h3>
                <p className="text-neutral-500 mt-1">Chương này hiện chưa có nội dung trắc nghiệm.</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Leaderboard Modal */}
      {showLeaderboard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-neutral-900/40 backdrop-blur-sm" onClick={() => setShowLeaderboard(false)} />
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-neutral-100">
              <div className="flex items-center gap-2 text-amber-600">
                <Trophy className="w-5 h-5" />
                <h2 className="font-display font-bold text-lg text-neutral-900">Bảng xếp hạng</h2>
              </div>
              <button onClick={() => setShowLeaderboard(false)} className="text-neutral-400 hover:text-neutral-600 transition-colors p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 no-scrollbar">
              {leaderboard.length === 0 ? (
                <div className="text-center py-12 text-neutral-500">
                  Chưa có dữ liệu xếp hạng. Bạn hãy là người đầu tiên nhé!
                </div>
              ) : (
                <div className="divide-y divide-neutral-100">
                  {leaderboard.map((entry, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 hover:bg-neutral-50 transition-colors rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-sm ${idx === 0 ? 'bg-amber-100 text-amber-700' : idx === 1 ? 'bg-neutral-200 text-neutral-700' : idx === 2 ? 'bg-orange-100 text-orange-700' : 'bg-neutral-50 text-neutral-500'}`}>
                          {idx + 1}
                        </div>
                        <div>
                          <div className="font-medium text-neutral-900">{entry.name}</div>
                          <div className="text-xs text-neutral-500">
                            {new Date(entry.timestamp).toLocaleString('vi-VN')}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-display font-bold text-indigo-600">
                          {entry.correct} <span className="text-xs font-normal text-neutral-400">/ {entry.total}</span>
                        </div>
                        <div className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">
                          Điểm
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-neutral-100 bg-neutral-50 rounded-b-2xl">
              <button 
                onClick={() => setShowLeaderboard(false)}
                className="w-full py-2.5 bg-white border border-neutral-200 rounded-xl text-sm font-medium text-neutral-700 hover:bg-neutral-50 hover:border-neutral-300 transition-colors"
              >
                Đóng lại
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

