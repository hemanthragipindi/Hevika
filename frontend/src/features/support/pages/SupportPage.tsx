import React, { useState } from 'react';
import { api } from '../../../services/api';

interface Ticket {
  id: string;
  subject: string;
  status: string;
  priority: string;
  category: string | null;
  created_at: string;
  messages: { id: string; sender_type: string; message: string; created_at: string }[];
}

const CATEGORIES = [
  { value: 'GENERAL', label: '💬 General Inquiry' },
  { value: 'ACCOUNT', label: '👤 Account & Security' },
  { value: 'LOAN', label: '💰 Loans & Credit' },
  { value: 'PAYMENT', label: '💳 Payments & Withdrawals' },
  { value: 'OTHER', label: '📋 Other' },
];

const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High - Urgent' },
];

const STATUS_COLORS: Record<string, string> = {
  OPEN: 'rgba(59,130,246,0.15)',
  IN_PROGRESS: 'rgba(234,179,8,0.15)',
  RESOLVED: 'rgba(34,197,94,0.15)',
  CLOSED: 'rgba(156,163,175,0.15)',
};
const STATUS_TEXT: Record<string, string> = {
  OPEN: 'var(--primary)',
  IN_PROGRESS: '#ca8a04',
  RESOLVED: 'var(--success)',
  CLOSED: 'var(--text-secondary)',
};

export const SupportPage: React.FC = () => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [priority, setPriority] = useState('MEDIUM');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [showTickets, setShowTickets] = useState(false);
  const [expandedTicket, setExpandedTicket] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post('/support/tickets', { subject, message, category, priority });
      setSuccess(true);
      setSubject('');
      setMessage('');
      setCategory('GENERAL');
      setPriority('MEDIUM');
      setTimeout(() => setSuccess(false), 5000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit your message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadTickets = async () => {
    if (showTickets) { setShowTickets(false); return; }
    setTicketsLoading(true);
    try {
      const { data } = await api.get<Ticket[]>('/support/tickets');
      setTickets(data);
      setShowTickets(true);
    } catch {
      setShowTickets(true);
    } finally {
      setTicketsLoading(false);
    }
  };

  return (
    <div className="page-container">
      {/* Fixed Toast Notification */}
      {success && (
        <div style={{
          position: 'fixed',
          top: '80px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          background: 'var(--bg-primary)',
          boxShadow: '0 8px 32px rgba(34,197,94,0.25), var(--shadow-outset)',
          borderRadius: '14px',
          padding: '1rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          border: '1px solid rgba(34,197,94,0.3)',
          minWidth: '280px',
          maxWidth: '90vw',
          animation: 'slideDown 0.3s ease',
        }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(34,197,94,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '1.1rem' }}>✅</div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>Message Sent!</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '2px' }}>We'll get back to you within 24 hours.</div>
          </div>
        </div>
      )}

      <div className="section stack-v" style={{ gap: '0.5rem' }}>
        <h1 className="section-title" style={{ margin: 0 }}>Contact Us</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>We're here to help. Send us a message and we'll respond shortly.</p>
      </div>

      <div className="grid-responsive" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.5rem' }}>

        {/* Contact Info Cards */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h2 className="section-subtitle">Get in Touch</h2>

          {[
            { icon: '📧', title: 'Email', desc: 'support@hevikafunds.in', sub: 'Response within 24 hours' },
            { icon: '📞', title: 'Phone', desc: '+91 98765 43210', sub: 'Mon–Fri, 9AM – 6PM IST' },
            { icon: '📍', title: 'Office', desc: 'Hyderabad, Telangana', sub: 'India – 500032' },
          ].map(item => (
            <div key={item.title} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '12px', boxShadow: 'var(--shadow-inset)' }}>
              <div style={{ fontSize: '1.5rem', flexShrink: 0, lineHeight: 1 }}>{item.icon}</div>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{item.title}</div>
                <div style={{ color: 'var(--primary)', fontSize: '0.9rem', fontWeight: 500 }}>{item.desc}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '2px' }}>{item.sub}</div>
              </div>
            </div>
          ))}

          {/* My Tickets */}
          <div style={{ marginTop: '0.5rem' }}>
            <button
              className={`btn ${showTickets ? 'btn-secondary' : 'btn-primary'}`}
              style={{ width: '100%', padding: '0.75rem' }}
              onClick={loadTickets}
              disabled={ticketsLoading}
            >
              {ticketsLoading ? 'Loading...' : showTickets ? 'Hide My Tickets' : '📋 View My Tickets'}
            </button>

            {showTickets && (
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {tickets.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', textAlign: 'center', margin: 0 }}>No tickets submitted yet.</p>
                ) : (
                  tickets.map(t => (
                    <div
                      key={t.id}
                      style={{ padding: '0.875rem', background: 'var(--bg-secondary)', borderRadius: '10px', boxShadow: 'var(--shadow-outset)', cursor: 'pointer' }}
                      onClick={() => setExpandedTicket(expandedTicket === t.id ? null : t.id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <div style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text-primary)', flex: 1 }}>{t.subject}</div>
                        <span style={{
                          background: STATUS_COLORS[t.status] || 'rgba(156,163,175,0.15)',
                          color: STATUS_TEXT[t.status] || 'var(--text-secondary)',
                          fontSize: '0.7rem', fontWeight: 600, padding: '2px 8px',
                          borderRadius: '999px', flexShrink: 0
                        }}>{t.status}</span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        {new Date(t.created_at).toLocaleDateString()} · {t.category || 'GENERAL'}
                      </div>
                      {expandedTicket === t.id && t.messages.length > 0 && (
                        <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--bg-tertiary)', borderRadius: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)', borderLeft: '3px solid var(--primary)' }}>
                          {t.messages[0].message}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Contact Form */}
        <div className="card">
          <h2 className="section-subtitle" style={{ marginBottom: '1.5rem' }}>Send a Message</h2>


          {error && (
            <div style={{ padding: '1rem', background: 'rgba(239,68,68,0.1)', color: 'var(--error)', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.9rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Category */}
            <div className="stack-v" style={{ gap: '0.5rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>Category</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.5rem' }}>
                {CATEGORIES.map(c => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCategory(c.value)}
                    style={{
                      padding: '0.5rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.2s',
                      background: category === c.value ? 'rgba(var(--primary-rgb, 0,102,255), 0.1)' : 'var(--bg-secondary)',
                      borderColor: category === c.value ? 'var(--primary)' : 'var(--border)',
                      color: category === c.value ? 'var(--primary)' : 'var(--text-secondary)',
                      boxShadow: category === c.value ? 'var(--shadow-inset)' : 'var(--shadow-outset)',
                      fontWeight: category === c.value ? 600 : 400,
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Subject */}
            <div className="stack-v" style={{ gap: '0.5rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>Subject</label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="Brief description of your issue"
                required
                style={{
                  padding: '0.875rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  fontSize: '0.9rem',
                  boxShadow: 'var(--shadow-inset)',
                  outline: 'none',
                  width: '100%',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Message */}
            <div className="stack-v" style={{ gap: '0.5rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>Message</label>
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Describe your issue in detail..."
                required
                rows={5}
                style={{
                  padding: '0.875rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  fontSize: '0.9rem',
                  boxShadow: 'var(--shadow-inset)',
                  outline: 'none',
                  width: '100%',
                  boxSizing: 'border-box',
                  resize: 'vertical',
                  fontFamily: 'inherit',
                  lineHeight: 1.6,
                }}
              />
            </div>

            {/* Priority */}
            <div className="stack-v" style={{ gap: '0.5rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>Priority</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {PRIORITIES.map(p => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriority(p.value)}
                    style={{
                      flex: 1,
                      padding: '0.5rem',
                      borderRadius: '8px',
                      border: '1px solid',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: priority === p.value ? (p.value === 'HIGH' ? 'rgba(239,68,68,0.1)' : priority === p.value ? 'rgba(var(--primary-rgb, 0,102,255), 0.1)' : 'var(--bg-secondary)') : 'var(--bg-secondary)',
                      borderColor: priority === p.value ? (p.value === 'HIGH' ? 'var(--error)' : 'var(--primary)') : 'var(--border)',
                      color: priority === p.value ? (p.value === 'HIGH' ? 'var(--error)' : 'var(--primary)') : 'var(--text-secondary)',
                      fontWeight: priority === p.value ? 600 : 400,
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !subject.trim() || !message.trim()}
              style={{ padding: '1rem', fontSize: '1rem', marginTop: '0.25rem' }}
            >
              {loading ? 'Sending...' : '✉️ Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
