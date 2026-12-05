'use client';

import { useState, type FormEvent } from 'react';
import { Icon } from '@/components/ui/icon';
import { analysisService } from '@/services/analysis.service';

const suggestions = ['How do I improve my jab?', 'Help me build a weekly routine', 'What should I focus on as a beginner?'];

export function CoachWorkspace() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function askCoach(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || loading) return;
    setLoading(true);
    setError('');
    setAnswer('');
    try {
      const result = await analysisService.askCoach(prompt);
      setAnswer(result.response);
      setQuestion('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The coach could not respond. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return <section className="coach-workspace">
    <div className="coach-workspace-head"><span className="coach-avatar"><Icon name="sparkles" size={21} /></span><div><strong>Your AI coach</strong><span><span className="status-dot status-dot-live" /> Ready when you are</span></div><span className="coach-beta">PREVIEW</span></div>
    <div className="coach-conversation">
      <div className="coach-welcome"><div className="welcome-sparkle"><Icon name="sparkles" size={21} /></div><span className="eyebrow">LET’S WORK ON YOUR GAME</span><h2>What’s on your mind?</h2><p>Ask a boxing question, talk through a training goal, or get help planning your next session.</p></div>
      <div className="prompt-suggestions">{suggestions.map((suggestion) => <button key={suggestion} onClick={() => setQuestion(suggestion)} type="button">{suggestion}<Icon name="arrowUpRight" size={14} /></button>)}</div>
      {answer && <div className="coach-response"><span className="response-avatar"><Icon name="sparkles" size={16} /></span><div><span className="eyebrow">YOUR COACH</span><p>{answer}</p></div></div>}
      {error && <div className="form-error coach-error" role="alert"><Icon name="activity" size={17} />{error}</div>}
    </div>
    <form className="coach-input-wrap" onSubmit={askCoach}><label className="visually-hidden" htmlFor="coach-question">Ask your coach a question</label><textarea id="coach-question" onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder="Ask your coach anything…" value={question} /><div className="coach-input-foot"><span>Boxing tips are for training support, not medical advice.</span><button aria-label="Send question" className="send-button" disabled={!question.trim() || loading} type="submit">{loading ? <span className="loading-dot" /> : <Icon name="send" size={17} />}</button></div></form>
  </section>;
}
