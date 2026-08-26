import React, { useState } from 'react';
import '../styles/support.css';

const FAQ_DATA = [
  {
    id: 1,
    question: "How long does it take to process a loan application?",
    answer: "Most loan applications are processed within 24-48 hours. If additional documentation is required, it may take up to 3-5 business days. You can track your application status in the Dashboard."
  },
  {
    id: 2,
    question: "What are the requirements for opening an account?",
    answer: "To open an account, you need to be at least 18 years old, have a valid government-issued ID, and provide proof of address. Additional documents may be requested based on your account tier."
  },
  {
    id: 3,
    question: "How do I reset my password?",
    answer: "You can reset your password by clicking on the 'Forgot Password' link on the login page. A reset link will be sent to your registered email address."
  },
  {
    id: 4,
    question: "Are there any hidden fees?",
    answer: "No, we believe in complete transparency. All fees and charges are clearly outlined in your account agreement and loan terms before you commit to anything."
  }
];

export const SupportPage: React.FC = () => {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const toggleFaq = (id: number) => {
    setActiveFaq(activeFaq === id ? null : id);
  };

  const filteredFaqs = FAQ_DATA.filter(faq => 
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="support-page">
      <div className="support-header">
        <h1 className="support-title">How can we help you?</h1>
        <p className="support-subtitle">Search our knowledge base or get in touch with our support team.</p>
      </div>

      <div className="support-search">
        <span className="search-icon">🔍</span>
        <input 
          type="text" 
          placeholder="Search for answers..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {!searchQuery && (
        <div className="support-grid">
          <a href="#account" className="support-category glass">
            <div className="category-icon">👤</div>
            <h3 className="category-title">Account & Security</h3>
            <p className="category-desc">Manage your profile, security settings, and login issues.</p>
          </a>
          
          <a href="#loans" className="support-category glass">
            <div className="category-icon">💰</div>
            <h3 className="category-title">Loans & Credit</h3>
            <p className="category-desc">Information about loan applications, interest rates, and repayment.</p>
          </a>
          
          <a href="#wallet" className="support-category glass">
            <div className="category-icon">💳</div>
            <h3 className="category-title">Wallet & Payments</h3>
            <p className="category-desc">Help with adding money, withdrawing, and processing transactions.</p>
          </a>
        </div>
      )}

      <div className="faq-section">
        <h2 className="faq-title">{searchQuery ? "Search Results" : "Frequently Asked Questions"}</h2>
        <div className="faq-list">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map(faq => (
              <div 
                key={faq.id} 
                className={`faq-item glass ${activeFaq === faq.id ? 'active' : ''}`}
              >
                <div 
                  className="faq-question" 
                  onClick={() => toggleFaq(faq.id)}
                >
                  {faq.question}
                  <span className="faq-icon">▼</span>
                </div>
                <div className="faq-answer">
                  <p>{faq.answer}</p>
                </div>
              </div>
            ))
          ) : (
            <p style={{ color: 'var(--text-secondary)' }}>No results found for "{searchQuery}". Please try another search term or contact support.</p>
          )}
        </div>
      </div>

      <div className="contact-section">
        <div className="contact-card glass">
          <div className="category-icon">💬</div>
          <h3>Live Chat</h3>
          <p>Get instant help from our support agents.</p>
          <button className="contact-btn">Start Chat</button>
        </div>
        
        <div className="contact-card glass">
          <div className="category-icon">✉️</div>
          <h3>Email Support</h3>
          <p>Send us an email and we'll reply within 24h.</p>
          <button className="contact-btn secondary">Send Email</button>
        </div>
        
        <div className="contact-card glass">
          <div className="category-icon">📞</div>
          <h3>Phone Support</h3>
          <p>Call us Monday to Friday, 9AM - 6PM EST.</p>
          <button className="contact-btn secondary">Call 1-800-FINTECH</button>
        </div>
      </div>
    </div>
  );
};
