import React, { useMemo, useState } from 'react';
import { useData } from '../contexts/DataContext';
import { Users, Mail, Building2 } from 'lucide-react';

export default function MentorsPage() {
  const { mentors, students } = useData();
  const [selectedMentor, setSelectedMentor] = useState(null);

  const mentorRows = useMemo(() => {
    return mentors.map(m => {
      const mentees = students.filter(s => s.mentor_id === m.id);
      const highRisk = mentees.filter(s => s.risk_level === 'High').length;
      return { mentor: m, mentees, highRisk };
    });
  }, [mentors, students]);

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700 }}>Mentors</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          See which students are assigned to each mentor.
        </p>
      </div>

      <div className="grid-2" style={{ gap: '1rem' }}>
        {mentorRows.map(row => (
          <div key={row.mentor.id} className="card" style={{ cursor: 'pointer' }} onClick={() => setSelectedMentor(row)}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div className="avatar avatar-sm" style={{ background: 'linear-gradient(135deg, #9f7aea, #667eea)' }}>
                  {row.mentor.name?.[0] || 'M'}
                </div>
                <div>
                  <div style={{ fontWeight: 800 }}>{row.mentor.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{row.mentor.specialization || 'Mentor'}</div>
                </div>
              </div>
              <span className="badge badge-info">
                <Users size={12} /> {row.mentees.length}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="badge badge-online">
                <Building2 size={12} /> {row.mentor.department}
              </span>
              {row.highRisk > 0 && (
                <span className="badge badge-high">High risk: {row.highRisk}</span>
              )}
            </div>

            <div style={{ marginTop: '0.8rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Click to view mentor details and assigned students.
            </div>
          </div>
        ))}
      </div>

      {selectedMentor && (
        <div className="modal-overlay" onClick={() => setSelectedMentor(null)}>
          <div className="modal animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div className="avatar avatar-lg" style={{ background: 'linear-gradient(135deg, #9f7aea, #667eea)' }}>
                  {selectedMentor.mentor.name?.[0] || 'M'}
                </div>
                <div>
                  <div className="modal-title">{selectedMentor.mentor.name}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {selectedMentor.mentor.department} • {selectedMentor.mentor.specialization || 'Mentor'}
                  </div>
                  <div style={{ marginTop: '6px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <Mail size={14} style={{ display: 'inline', marginRight: '6px' }} />
                    {selectedMentor.mentor.email}
                  </div>
                </div>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setSelectedMentor(null)}>✕</button>
            </div>

            <div className="card-title" style={{ marginBottom: '0.75rem' }}>
              Assigned Students ({selectedMentor.mentees.length})
            </div>

            {selectedMentor.mentees.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No students assigned.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {selectedMentor.mentees.map(s => (
                  <div key={s.id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: '10px',
                    border: '1px solid var(--color-border)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div className="avatar avatar-sm" style={{
                        background: s.risk_level === 'High' ? 'rgba(252,129,129,0.2)' : 'rgba(72,187,120,0.2)',
                        color: s.risk_level === 'High' ? 'var(--risk-high)' : 'var(--color-accent-green)'
                      }}>
                        {s.name?.[0] || '?'}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700 }}>{s.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.student_id} • {s.department}</div>
                      </div>
                    </div>
                    <span className={`badge ${s.risk_level === 'High' ? 'badge-high' : s.risk_level === 'Medium' ? 'badge-medium' : 'badge-low'}`}>
                      {s.risk_level}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

