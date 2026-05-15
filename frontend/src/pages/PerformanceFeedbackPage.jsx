import React, { useMemo } from 'react';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { MessageSquare } from 'lucide-react';

/** Demo login uid → mentors collection id */
const DEMO_MENTOR_UID_TO_ID = {
  'demo-mentor-001': 'M001',
};

/** Demo student login uid → demo student row (see AuthContext DEMO_USERS.student) */
const DEMO_STUDENT_UID_TO_ID = {
  'demo-student-001': 'STU001',
};

function resolveLoggedInStudentRows(students, user) {
  if (!user) return [];

  const byDemoUid = DEMO_STUDENT_UID_TO_ID[user.uid];
  if (byDemoUid) {
    const row = students.find((s) => s.student_id === byDemoUid);
    return row ? [row] : [];
  }

  const email = (user.email || '').trim().toLowerCase();
  if (email) {
    const byEmail = students.filter(
      (s) => (s.email || '').trim().toLowerCase() === email,
    );
    if (byEmail.length) return byEmail;
  }

  return [];
}

export default function PerformanceFeedbackPage() {
  const { students, mentors, updateStudent } = useData();
  const { userRole, user } = useAuth();

  const canEditMentorFields = userRole === 'admin' || userRole === 'mentor';

  const visibleStudents = useMemo(() => {
    if (userRole === 'admin') return students;
    if (userRole === 'mentor') {
      const email = (user?.email || '').trim().toLowerCase();
      const byEmailMentor = email
        ? students.filter((s) => {
            const m = mentors.find((x) => x.id === s.mentor_id);
            return m && (m.email || '').trim().toLowerCase() === email;
          })
        : [];
      if (byEmailMentor.length) return byEmailMentor;
      const mid = DEMO_MENTOR_UID_TO_ID[user?.uid];
      return mid ? students.filter((s) => s.mentor_id === mid) : [];
    }
    return resolveLoggedInStudentRows(students, user);
  }, [students, mentors, user, userRole]);

  const clampMarks = (raw) => {
    const n = Number(raw);
    if (!Number.isFinite(n)) return 0;
    return Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
  };

  const onMentorField = (student, patch) => {
    updateStudent(student.student_id, patch);
  };

  const canEditReflection =
    userRole === 'student' || userRole === 'admin' || userRole === 'mentor';

  const labelStyle = { display: 'block', fontWeight: 600, fontSize: '0.8rem', marginBottom: '0.35rem', color: 'var(--text-secondary)' };
  const hintStyle = { fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem', marginBottom: 0 };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'linear-gradient(135deg, rgba(99,179,237,0.2), rgba(159,122,234,0.25))',
            display: 'grid',
            placeItems: 'center',
            border: '1px solid rgba(99,179,237,0.25)',
          }}
        >
          <MessageSquare size={22} style={{ color: 'var(--color-accent-cyan)' }} />
        </div>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, marginBottom: 2 }}>
            Performance &amp; feedback
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: 0 }}>
            {canEditMentorFields
              ? 'Record each student’s overall performance and mentor feedback. Students add their own reflection below.'
              : 'View mentor feedback and update your personal reflection.'}
          </p>
        </div>
      </div>

      {userRole === 'student' && visibleStudents.length === 0 && (
        <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1rem', borderLeft: '3px solid var(--color-accent-orange)' }}>
          <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            No profile is linked to this account. Use demo student login, or ask an admin to set your student email to match your login.
          </p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {visibleStudents.map((student) => (
          <div key={student.student_id} className="card" style={{ padding: '1.15rem 1.35rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem', borderBottom: '1px solid rgba(99,179,237,0.12)', paddingBottom: '0.85rem' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>{student.name}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  {student.department}
                  {student.assigned_mentor ? ` · Mentor: ${student.assigned_mentor}` : ''}
                </div>
              </div>
              <span
                className={`badge ${
                  student.risk_level === 'High'
                    ? 'badge-high'
                    : student.risk_level === 'Medium'
                      ? 'badge-medium'
                      : 'badge-low'
                }`}
              >
                Risk {student.risk_level}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
                gap: '1rem',
                marginBottom: '1rem',
              }}
            >
              <div>
                <label style={labelStyle} htmlFor={`perf-marks-${student.student_id}`}>Overall performance (%)</label>
                <input
                  id={`perf-marks-${student.student_id}`}
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  className="form-input"
                  disabled={!canEditMentorFields}
                  value={student.marks}
                  onChange={(e) =>
                    canEditMentorFields &&
                    onMentorField(student, { marks: clampMarks(e.target.value) })
                  }
                />
                {!canEditMentorFields && <p style={hintStyle}>Set by mentor or admin (feeds dashboards and risk model).</p>}
              </div>
              <div>
                <label style={labelStyle} htmlFor={`perf-beh-${student.student_id}`}>Behaviour (1–5)</label>
                <select
                  id={`perf-beh-${student.student_id}`}
                  className="form-input"
                  disabled={!canEditMentorFields}
                  value={student.behaviour}
                  onChange={(e) =>
                    canEditMentorFields &&
                    onMentorField(student, { behaviour: Number(e.target.value) })
                  }
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={labelStyle} htmlFor={`perf-mf-${student.student_id}`}>Mentor feedback</label>
              <textarea
                id={`perf-mf-${student.student_id}`}
                className="form-input"
                rows={3}
                disabled={!canEditMentorFields}
                placeholder="Strengths, focus areas, follow-ups…"
                value={student.mentor_feedback || ''}
                onChange={(e) =>
                  canEditMentorFields && onMentorField(student, { mentor_feedback: e.target.value })
                }
                style={{ minHeight: 72, resize: 'vertical' }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={labelStyle} htmlFor={`perf-if-${student.student_id}`}>Issues / context (internal)</label>
              <textarea
                id={`perf-if-${student.student_id}`}
                className="form-input"
                rows={2}
                disabled={!canEditMentorFields}
                placeholder="Financial stress, health, attendance context…"
                value={student.issue_feedback || ''}
                onChange={(e) =>
                  canEditMentorFields && onMentorField(student, { issue_feedback: e.target.value })
                }
                style={{ minHeight: 56, resize: 'vertical' }}
              />
            </div>

            <div>
              <label style={labelStyle} htmlFor={`perf-sn-${student.student_id}`}>
                Student reflection &amp; goals
                {canEditMentorFields && <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}> — filled by student</span>}
              </label>
              <textarea
                id={`perf-sn-${student.student_id}`}
                className="form-input"
                rows={3}
                placeholder="What I'm working on, goals, doubts…"
                value={student.student_performance_notes || ''}
                disabled={!canEditReflection}
                onChange={(e) =>
                  canEditReflection &&
                  onMentorField(student, { student_performance_notes: e.target.value })
                }
                style={{ minHeight: 72, resize: 'vertical' }}
              />
              {canEditReflection && (
                <p style={hintStyle}>Updates save as you type.</p>
              )}
            </div>
          </div>
        ))}

        {visibleStudents.length === 0 && userRole !== 'student' && (
          <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No students to show for this role.
          </div>
        )}
      </div>
    </div>
  );
}
