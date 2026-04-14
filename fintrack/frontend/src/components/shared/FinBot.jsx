import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/services/api';
import useAuthStore from '@/store/authStore';

const SUGGESTIONS = [
  'How am I doing this month?',
  'Where am I overspending?',
  'How can I pay off debt faster?',
  'Should I invest more or save more?',
  'Give me a budget recommendation',
  'How is my savings rate?',
];

const WELCOME = `Hi! I'm **FinBot** 👋 I can see your real financial data and give you specific advice.

Ask me anything about your money — spending, debt, savings, or investments.`;

function parseMarkdown(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code style="background:rgba(108,99,255,0.15);padding:1px 6px;border-radius:4px;font-size:12px;font-family:monospace">$1</code>')
    .replace(/^• (.+)$/gm, '<div style="display:flex;gap:6px;margin:2px 0"><span style="color:var(--accent);flex-shrink:0">•</span><span>$1</span></div>')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');
}

// ── Locked state for free users ───────────────────────────
function LockedState({ onUpgrade }) {
  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'28px 20px', textAlign:'center', gap:14 }}>
      <div style={{ fontSize:44 }}>🔒</div>
      <div style={{ fontWeight:600, fontSize:15 }}>FinBot is a Pro feature</div>
      <p style={{ color:'var(--text2)', fontSize:13.5, lineHeight:1.6, maxWidth:240 }}>
        Upgrade to Pro to get unlimited AI-powered advice based on your real financial data.
      </p>
      <div style={{ background:'var(--bg3)', borderRadius:10, padding:'14px 16px', width:'100%', fontSize:13 }}>
        <div style={{ color:'var(--text2)', marginBottom:8 }}>Pro includes:</div>
        {['AI financial assistant','Unlimited budgets','PDF export','No ads','Bank sync'].map(f => (
          <div key={f} style={{ display:'flex', gap:8, alignItems:'center', marginBottom:5, color:'var(--text)', fontSize:12.5 }}>
            <span style={{ color:'var(--green)', flexShrink:0 }}>✓</span>{f}
          </div>
        ))}
      </div>
      <button className="btn btn-primary w-full" onClick={onUpgrade} style={{ marginTop:4 }}>
        Upgrade to Pro — ₹399/mo
      </button>
      <p style={{ fontSize:11, color:'var(--text3)' }}>Cancel anytime</p>
    </div>
  );
}

// ── Usage bar ─────────────────────────────────────────────
function UsageBar({ used, limit }) {
  const pct = Math.min(100, Math.round(used / limit * 100));
  const col = pct >= 90 ? 'var(--red)' : pct >= 70 ? 'var(--orange)' : 'var(--accent)';
  return (
    <div style={{ padding:'6px 14px 2px', flexShrink:0 }}>
      <div style={{ display:'flex', justifyContent:'space-between', fontSize:10.5, color:'var(--text3)', marginBottom:3 }}>
        <span>Daily messages</span>
        <span style={{ color: pct >= 90 ? 'var(--red)' : 'var(--text3)' }}>{used}/{limit} used</span>
      </div>
      <div style={{ height:3, background:'var(--bg3)', borderRadius:2, overflow:'hidden' }}>
        <div style={{ height:'100%', width:`${pct}%`, background:col, borderRadius:2, transition:'width .3s' }} />
      </div>
    </div>
  );
}

// ── Main FinBot component ─────────────────────────────────
export default function FinBot() {
  const { user } = useAuthStore();
  const isPro = user?.plan === 'pro';

  const [open, setOpen]       = useState(false);
  const [input, setInput]     = useState('');
  const [loading, setLoading] = useState(false);
  const [hasNotif, setHasNotif] = useState(true);
  const [usage, setUsage]     = useState({ used: 0, limit: isPro ? 100 : 10, remaining: isPro ? 100 : 10 });
  const [messages, setMessages] = useState([{ role: 'assistant', content: WELCOME }]);
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);
  const historyRef= useRef([]); // tracks conversation without re-renders

  // Fetch daily usage on open
  const { data: usageData } = useQuery({
    queryKey: ['ai-usage'],
    queryFn: () => api.get('/ai/usage').then(r => r.data.data),
    enabled: open && isPro,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (usageData) setUsage(usageData);
  }, [usageData]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (open) {
      setHasNotif(false);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [open]);

  const send = async (text) => {
    const userMsg = (text || input).trim();
    if (!userMsg || loading) return;
    if (usage.remaining <= 0) return;

    setInput('');

    // Add user message to UI and history
    const userEntry = { role: 'user', content: userMsg };
    setMessages(prev => [...prev, userEntry]);
    historyRef.current = [...historyRef.current.slice(-10), userEntry]; // keep last 10 turns

    setLoading(true);

    try {
      const { data } = await api.post('/ai/chat', {
        messages: historyRef.current,
      });

      const reply = data.data.reply;
      const assistantEntry = { role: 'assistant', content: reply };

      setMessages(prev => [...prev, assistantEntry]);
      historyRef.current = [...historyRef.current, assistantEntry];

      // Update usage counter
      if (data.data.usage) setUsage(data.data.usage);

    } catch (err) {
      const errMsg = err.response?.data?.message || 'Something went wrong. Please try again.';
      const isLimit = err.response?.data?.code === 'RATE_LIMIT';

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: isLimit
          ? `You've reached your daily limit of ${usage.limit} messages. ${isPro ? 'Limit resets at midnight.' : 'Upgrade to Pro for 100 messages/day.'}`
          : `⚠ ${errMsg}`,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const handleUpgrade = () => {
    setOpen(false);
    window.location.href = '/settings?tab=plan';
  };

  return (
    <>
      {/* ── Floating button ── */}
      <button
        onClick={() => setOpen(o => !o)}
        aria-label="Open FinBot AI assistant"
        style={{
          position: 'fixed', bottom: 28, right: 28, zIndex: 999,
          width: 56, height: 56, borderRadius: '50%',
          background: 'var(--accent)', border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 24px rgba(108,99,255,0.45)',
          transition: 'transform .2s, box-shadow .2s',
        }}
        onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; e.currentTarget.style.boxShadow = '0 8px 32px rgba(108,99,255,0.6)'; }}
        onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 24px rgba(108,99,255,0.45)'; }}
      >
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
          </svg>
        )}
        {hasNotif && !open && (
          <div style={{
            position:'absolute', top:2, right:2,
            width:14, height:14, borderRadius:'50%',
            background:'#f87171', border:'2px solid var(--bg)',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:8, color:'#fff', fontWeight:700,
          }}>1</div>
        )}
      </button>

      {/* ── Chat panel ── */}
      {open && (
        <div style={{
          position: 'fixed', bottom: 96, right: 28, zIndex: 998,
          width: 360, maxWidth: 'calc(100vw - 40px)',
          background: 'var(--card)', border: '1px solid var(--border2)',
          borderRadius: 20, display: 'flex', flexDirection: 'column',
          maxHeight: 'calc(100vh - 140px)', overflow: 'hidden',
          boxShadow: '0 16px 56px rgba(0,0,0,0.55)',
          animation: 'slideUp .2s ease',
        }}>
          {/* Header */}
          <div style={{
            padding: '14px 18px', background: 'var(--accent)',
            display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
            borderRadius: '20px 20px 0 0',
          }}>
            <div style={{
              width: 38, height: 38, borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
              flexShrink: 0,
            }}>🤖</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>FinBot</div>
              <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 1 }}>
                {loading ? 'Thinking...' : isPro ? 'AI finance assistant · Pro' : 'AI finance assistant · Free'}
              </div>
            </div>
            {/* Live status dot */}
            <div style={{
              width: 9, height: 9, borderRadius: '50%', flexShrink: 0,
              background: loading ? '#fbbf24' : '#4ade80',
              animation: loading ? 'pulse 1s infinite' : 'none',
              boxShadow: loading ? '0 0 6px #fbbf24' : '0 0 6px #4ade80',
            }} />
          </div>

          {/* Body — either locked or chat */}
          {!isPro ? (
            <LockedState onUpgrade={handleUpgrade} />
          ) : (
            <>
              {/* Usage bar */}
              <UsageBar used={usage.used} limit={usage.limit} />

              {/* Messages */}
              <div style={{
                flex: 1, overflowY: 'auto', padding: '12px 14px',
                display: 'flex', flexDirection: 'column', gap: 10,
                minHeight: 0,
              }}>
                {messages.map((m, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                    <div style={{
                      maxWidth: '88%',
                      padding: '10px 13px',
                      borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '4px 16px 16px 16px',
                      background: m.role === 'user' ? 'var(--accent)' : 'var(--bg3)',
                      color: m.role === 'user' ? '#fff' : 'var(--text)',
                      fontSize: 13.5, lineHeight: 1.6,
                    }}
                      dangerouslySetInnerHTML={{ __html: parseMarkdown(m.content) }}
                    />
                  </div>
                ))}

                {/* Typing indicator */}
                {loading && (
                  <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                    <div style={{
                      padding: '12px 16px', borderRadius: '4px 16px 16px 16px',
                      background: 'var(--bg3)', display: 'flex', gap: 5, alignItems: 'center',
                    }}>
                      {[0, 200, 400].map(d => (
                        <div key={d} style={{
                          width: 7, height: 7, borderRadius: '50%', background: 'var(--accent)',
                          animation: `pulse 1.2s ease-in-out ${d}ms infinite`,
                        }} />
                      ))}
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Quick suggestions — only on first open */}
              {messages.length === 1 && !loading && (
                <div style={{ padding: '0 14px 10px', display: 'flex', flexWrap: 'wrap', gap: 6, flexShrink: 0 }}>
                  {SUGGESTIONS.slice(0, 4).map(s => (
                    <button key={s} onClick={() => send(s)}
                      style={{
                        background: 'var(--bg3)', border: '1px solid var(--border)',
                        borderRadius: 20, padding: '5px 11px', fontSize: 11.5,
                        color: 'var(--text2)', cursor: 'pointer', fontFamily: 'inherit',
                        transition: 'all .15s',
                      }}
                      onMouseEnter={e => { e.target.style.background='rgba(108,99,255,0.12)'; e.target.style.color='var(--accent)'; e.target.style.borderColor='rgba(108,99,255,0.4)'; }}
                      onMouseLeave={e => { e.target.style.background='var(--bg3)'; e.target.style.color='var(--text2)'; e.target.style.borderColor='var(--border)'; }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {/* Input row */}
              <div style={{
                padding: '10px 14px', borderTop: '1px solid var(--border)',
                display: 'flex', gap: 8, alignItems: 'flex-end', flexShrink: 0,
              }}>
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder={usage.remaining > 0 ? 'Ask about your finances…' : 'Daily limit reached'}
                  disabled={usage.remaining <= 0 || loading}
                  style={{
                    flex: 1, resize: 'none', background: 'var(--bg3)',
                    border: '1px solid var(--border2)', borderRadius: 10,
                    padding: '9px 12px', fontSize: 13.5, color: 'var(--text)',
                    fontFamily: 'inherit', lineHeight: 1.5, outline: 'none',
                    maxHeight: 100, overflowY: 'auto',
                    opacity: usage.remaining <= 0 ? 0.5 : 1,
                  }}
                  onInput={e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px'; }}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }}
                  onBlur={e => { e.target.style.borderColor = 'var(--border2)'; }}
                />
                <button
                  onClick={() => send()}
                  disabled={!input.trim() || loading || usage.remaining <= 0}
                  style={{
                    width: 38, height: 38, borderRadius: 10, border: 'none', flexShrink: 0,
                    background: input.trim() && !loading && usage.remaining > 0 ? 'var(--accent)' : 'var(--bg3)',
                    color: input.trim() && !loading && usage.remaining > 0 ? '#fff' : 'var(--text3)',
                    cursor: input.trim() && !loading && usage.remaining > 0 ? 'pointer' : 'default',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all .15s',
                  }}
                  aria-label="Send"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"/>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                  </svg>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
