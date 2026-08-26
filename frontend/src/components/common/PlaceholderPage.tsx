import { Link } from 'react-router-dom';

interface PlaceholderPageProps {
  title: string;
}

export const PlaceholderPage = ({ title }: PlaceholderPageProps) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)', padding: '2rem' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>{title}</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>This feature is currently under development.</p>
      <Link to="/dashboard" style={{ padding: '0.75rem 1.5rem', background: 'var(--primary)', color: 'white', textDecoration: 'none', borderRadius: '8px', fontWeight: '500' }}>
        Return to Dashboard
      </Link>
    </div>
  );
};
