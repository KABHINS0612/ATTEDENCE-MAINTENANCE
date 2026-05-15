import React, { useMemo } from 'react';
import { useData } from '../contexts/DataContext';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

/** Fixed roll size for cohort stats (present / absent out of 10). */
const ROLL_SIZE = 10;

const TEACHER_PROFILE = {
  name: 'Mr. S. KABHIN',
  department: 'ECE',
  facultyId: 'TEA01',
  hodLine: 'MY HOD : Dr. N. MAHENDRAN, M.E., Ph.D.',
};

/** AI score mirrors cohort presence: 0 when none marked present → 100 when all roll present */
function cohortPresenceRoll(students) {
  const roster = students.slice(0, ROLL_SIZE);
  const presentInData = roster.filter((s) => s.attendance_status === 'present').length;
  /** Students not listed in roster count as absent for empty slots below ROLL_SIZE. */
  const presentCount = presentInData;
  const absentCount = ROLL_SIZE - presentCount;
  const attendancePct = Math.round((presentCount / ROLL_SIZE) * 1000) / 10;
  const aiScoreFromPresence = attendancePct;

  let lastAttendance = null;
  roster.forEach((s) => {
    if (!s.last_attendance) return;
    const t = new Date(s.last_attendance).getTime();
    if (!lastAttendance || t > lastAttendance) lastAttendance = new Date(t);
  });

  return {
    presentCount,
    absentCount,
    attendancePct,
    aiScore: aiScoreFromPresence,
    lastAttendance,
    trackedInDept: roster.length,
  };
}

function engagementLabel(score) {
  if (score <= 0) return 'Baseline';
  if (score < 35) return 'Rising';
  if (score < 70) return 'Building';
  return 'Strong cohort';
}

function engagementBadgeClass(score) {
  if (score <= 0) return 'badge-info';
  if (score < 35) return 'badge-medium';
  if (score < 70) return 'badge-purple';
  return 'badge-low';
}

export default function StudentDashboard() {
  const { students, attendance, lastMatchedStudentId } = useData();

  const lastMatchedStudent = useMemo(
    () => students.find((s) => s.student_id === lastMatchedStudentId) || null,
    [students, lastMatchedStudentId],
  );

  const cohort = useMemo(() => cohortPresenceRoll(students), [students]);

  const trendData = useMemo(() => {
    const now = new Date();
    const days = [];
    const map = new Map();

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(now);
      date.setDate(now.getDate() - offset);
      const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      map.set(label, { day: label, present: 0 });
      days.push(label);
    }

    attendance.forEach((item) => {
      const date = new Date(item.timestamp);
      const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (map.has(label)) {
        map.set(label, {
          day: label,
          present: map.get(label).present + 1,
        });
      }
    });

    return days.map((label) => map.get(label));
  }, [attendance]);

  const displayName = TEACHER_PROFILE.name;
  const attendanceStatus = lastMatchedStudent?.attendance_status || 'absent';
  const statusColor = attendanceStatus === 'present' ? 'var(--color-accent-green)' : 'var(--color-accent-orange)';

  const scoreColor =
    cohort.aiScore <= 0
      ? 'var(--text-muted)'
      : cohort.aiScore < 40
        ? 'var(--color-accent-orange)'
        : cohort.aiScore < 70
          ? 'var(--risk-medium)'
          : 'var(--color-accent-green)';

  const badgeClass = engagementBadgeClass(cohort.aiScore);

  return (
    <div className="animate-fade-in">
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(39, 120, 240, 0.14) 0%, rgba(81, 186, 160, 0.1) 100%)',
          border: '1px solid rgba(81, 186, 160, 0.18)',
          borderRadius: '18px',
          padding: '1.75rem 2rem',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        <div
          className="avatar avatar-xxl"
          style={{
            background: 'linear-gradient(135deg, #6d47fc, #3faef0)',
            fontSize: '1.8rem',
            flexShrink: 0,
          }}
        >
          {(displayName || 'S')[0]}
        </div>

        <div style={{ flex: 1, minWidth: '240px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', fontWeight: 700, margin: 0 }}>
            {displayName}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: '0.5rem 0 0.75rem' }}>
            {TEACHER_PROFILE.department} Department • Staff ID: {TEACHER_PROFILE.facultyId}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Latest fingerprint student</span>
              <strong style={{ color: statusColor, fontSize: '1rem', textTransform: 'capitalize' }}>
                {lastMatchedStudent ? lastMatchedStudent.name : 'Waiting for scan'}
              </strong>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Last scan</span>
              <strong style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>
                {lastMatchedStudent?.last_attendance ? new Date(lastMatchedStudent.last_attendance).toLocaleString() : 'Not scanned yet'}
              </strong>
            </div>
          </div>
        </div>

        <div style={{ minWidth: '210px', textAlign: 'right' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Live cohort score
          </div>
          <div style={{ fontSize: '2.7rem', fontWeight: 800, color: scoreColor, margin: '0.5rem 0' }}>
            {cohort.aiScore}%
          </div>
          <span className={`badge ${badgeClass}`} style={{ fontSize: '0.75rem' }}>
            {engagementLabel(cohort.aiScore)}
          </span>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>📊 Class attendance summary</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '1rem' }}>
            {[
              { label: 'Attendance %', value: `${cohort.attendancePct}%`, color: scoreColor },
              { label: 'Present', value: `${cohort.presentCount}/${ROLL_SIZE}`, color: 'var(--color-accent-green)' },
              { label: 'Absent', value: `${cohort.absentCount}/${ROLL_SIZE}`, color: 'var(--risk-high)' },
              { label: 'Records', value: cohort.trackedInDept, color: 'var(--text-muted)' },
            ].map((item) => (
              <div key={item.label} style={{ padding: '1rem', borderRadius: '14px', background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{item.label}</div>
                <div style={{ fontSize: '1.45rem', fontWeight: 700, color: item.color }}>{item.value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>🧠 Profile snapshot</h3>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.7 }}>
            <div><strong>Name:</strong> {displayName}</div>
            <div><strong>Department:</strong> {TEACHER_PROFILE.department}</div>
            <div><strong>Staff ID:</strong> {TEACHER_PROFILE.facultyId}</div>
            <div style={{ marginTop: '0.85rem' }}><strong>Live updates:</strong> Fingerprint scans refresh this page automatically.</div>
            <div style={{ marginTop: '0.85rem' }}><strong>Last scanned student:</strong> {lastMatchedStudent ? `${lastMatchedStudent.name} (${lastMatchedStudent.student_id})` : 'Waiting for scan'}</div>
            {lastMatchedStudent && (
              <div style={{ marginTop: '0.45rem', color: 'var(--text-secondary)' }}>
                Student fingerprint ID: {lastMatchedStudent.fingerprint_id}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title" style={{ marginBottom: '1rem' }}>📈 Fingerprint scan trend</div>
          <div style={{ height: '220px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,179,237,0.08)" />
                <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, ROLL_SIZE]} />
                <Tooltip formatter={(value) => [`${value} scan${value === 1 ? '' : 's'}`, 'Present']} />
                <Line type="monotone" dataKey="present" stroke="var(--color-accent-cyan)" strokeWidth={2.5} dot={{ r: 4, fill: 'var(--color-accent-cyan)' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center', marginTop: '0.75rem' }}>
            This chart is based on the latest fingerprint attendance events, so it updates immediately when scans arrive.
          </p>
        </div>

        <div className="card">
          <div className="card-title" style={{ marginBottom: '1rem' }}>🏛️ HOD</div>
          <div>
            <div style={{ marginBottom: '1rem', fontWeight: 700, fontSize: '1.05rem', lineHeight: 1.35 }}>
              Dr. N. MAHENDRAN, M.E., Ph.D.
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.6 }}>
              <div>Department: Electronics & Communication Engineering</div>
              <div style={{ marginTop: '0.65rem', fontWeight: 600 }}>Faculty: Mr. S. KABHIN</div>
              <div style={{ marginTop: '0.35rem' }}>Staff ID · {TEACHER_PROFILE.facultyId}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-title" style={{ marginBottom: '1rem' }}>🕐 Last cohort fingerprint</div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
          {trendData.some((point) => point.present > 0)
            ? `Last fingerprint attendance was recorded today and updates both the dashboard and graph in real time.`
            : 'No fingerprint attendance recorded yet.'}
        </p>
      </div>
    </div>
  );
}
