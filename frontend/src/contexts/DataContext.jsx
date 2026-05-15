import React, { createContext, useContext, useMemo, useState, useEffect, useCallback } from 'react';
import { allocateMentors, calculateRisk, classifyRisk, getDeptStats, processStudentData, quickSort } from '../utils/mlEngine';

const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

const now = () => new Date().toISOString();
const API_BASE = '/api';

function getCounselingNeeded(student) {
  // Simple rule-based counseling plan (editable later)
  let sessions = 0;
  const risk = Number(student.predicted_risk || 0);

  if (risk >= 70) sessions += 6;
  else if (risk >= 50) sessions += 4;
  else if (risk >= 30) sessions += 2;
  else sessions += 1;

  if (Number(student.attendance || 0) < 60) sessions += 2;
  if (Number(student.marks || 0) < 50) sessions += 2;
  if (Number(student.behaviour || 3) < 3) sessions += 1;
  if (student.financial_issue) sessions += 1;

  return Math.min(10, Math.max(1, sessions));
}

const DEMO_MENTORS = [
  { id: 'M001', name: 'Dr ', department: 'CSE', email: 'priya.sharma@college.edu', specialization: 'Machine Learning' },
  { id: 'M002', name: 'Prof. Ramesh Kumar', department: 'ECE', email: 'ramesh.kumar@college.edu', specialization: 'VLSI Design' },
  { id: 'M003', name: 'Dr. Anita Singh', department: 'MECH', email: 'anita.singh@college.edu', specialization: 'Thermal Engineering' },
];

const DEMO_STUDENTS = [
  {
    student_id: 'STU001',
    email: 'kaushik.kumar@mentoriq.edu',
    name: 'KAUSHIK KUMAR V',
    department: 'CSE',
    attendance: 45,
    marks: 38,
    behaviour: 2,
    financial_issue: true,
    predicted_risk: 72.5,
    issue_feedback: 'Family financial crisis affecting studies',
    mentor_feedback: 'Focus on backlog chapters; weekly check-in on assignments.',
    student_performance_notes: '',
    mentor_id: 'M001',
    fingerprint_id: 1, // Change this number to match the enrolled fingerprint ID
    last_attendance: null,
    attendance_status: 'absent',
  },
  {
    student_id: 'STU002',
    name: 'KARMUGILAN R',
    department: 'CSE',
    attendance: 82,
    marks: 78,
    behaviour: 4,
    financial_issue: false,
    predicted_risk: 22.1,
    issue_feedback: '',
    mentor_feedback: 'Strong fundamentals — consider advanced track projects.',
    student_performance_notes: '',
    mentor_id: 'M001',
    fingerprint_id: 2,
    last_attendance: null,
    attendance_status: 'absent',
  },
  {
    student_id: 'STU003',
    name: 'HARISH VISHWAK R K',
    department: 'ECE',
    attendance: 60,
    marks: 55,
    behaviour: 3,
    financial_issue: false,
    predicted_risk: 48.3,
    issue_feedback: 'Health issues',
    mentor_id: 'M002',
    fingerprint_id: 3,
    last_attendance: null,
    attendance_status: 'absent',
  },
  {
    student_id: 'STU004',
    name: 'KISHORE K',
    department: 'ECE',
    attendance: 35,
    marks: 30,
    behaviour: 2,
    financial_issue: true,
    predicted_risk: 85.0,
    issue_feedback: 'Absenteeism and financial difficulties',
    mentor_id: 'M002',
    fingerprint_id: 4,
    last_attendance: null,
    attendance_status: 'absent',
  },
  {
    student_id: 'STU005',
    name: 'KOWSHIK P',
    department: 'MECH',
    attendance: 91,
    marks: 88,
    behaviour: 5,
    financial_issue: false,
    predicted_risk: 8.5,
    issue_feedback: '',
    mentor_id: 'M003',
    fingerprint_id: 5,
    last_attendance: null,
    attendance_status: 'absent',
  },
  {
    student_id: 'STU006',
    name: 'KARTHIKEYAN K',
    department: 'MECH',
    attendance: 72,
    marks: 65,
    behaviour: 3,
    financial_issue: false,
    predicted_risk: 35.8,
    issue_feedback: '',
    mentor_id: 'M003',
    fingerprint_id: 6,
    last_attendance: null,
    attendance_status: 'absent',
  },
  {
    student_id: 'STU007',
    name: 'HARIHARAN L',
    department: 'CSE',
    attendance: 50,
    marks: 42,
    behaviour: 2,
    financial_issue: true,
    predicted_risk: 68.2,
    issue_feedback: 'Part-time job affecting attendance',
    mentor_id: 'M001',
    fingerprint_id: 7,
    last_attendance: null,
    attendance_status: 'absent',
  },
  {
    student_id: 'STU008',
    name: 'HARI KRISHNA K S',
    department: 'ECE',
    attendance: 88,
    marks: 82,
    behaviour: 4,
    financial_issue: false,
    predicted_risk: 18.3,
    issue_feedback: '',
    mentor_id: 'M002',
    fingerprint_id: 8,
    last_attendance: null,
    attendance_status: 'absent',
  },
  {
    student_id: 'STU009',
    name: 'KABIL B',
    department: 'CSE',
    attendance: 76,
    marks: 71,
    behaviour: 4,
    financial_issue: false,
    predicted_risk: 31.4,
    issue_feedback: '',
    mentor_id: 'M001',
    fingerprint_id: 9,
    last_attendance: null,
    attendance_status: 'absent',
  },
  {
    student_id: 'STU010',
    name: 'LOKESH KUMAR S',
    department: 'ECE',
    attendance: 68,
    marks: 62,
    behaviour: 3,
    financial_issue: false,
    predicted_risk: 39.6,
    issue_feedback: '',
    mentor_id: 'M002',
    fingerprint_id: 10,
    last_attendance: null,
    attendance_status: 'absent',
  },
].map(student => ({
  ...student,
  id: student.student_id,
  risk_level: classifyRisk(student.predicted_risk),
  assigned_mentor: DEMO_MENTORS.find(mentor => mentor.id === student.mentor_id)?.name || '',
  created_at: now(),
}));

const DEMO_MEETINGS = [
  { meeting_id: 'MTG001', mentor_id: 'M001', student_id: 'STU001', date: '2026-04-10', status: 'scheduled' },
  { meeting_id: 'MTG002', mentor_id: 'M001', student_id: 'STU002', date: '2026-04-08', status: 'attended' },
  { meeting_id: 'MTG003', mentor_id: 'M002', student_id: 'STU004', date: '2026-04-09', status: 'scheduled' },
].map(meeting => ({ ...meeting, id: meeting.meeting_id, created_at: now() }));

const DEMO_DEVICES = [
  { device_id: 'ESP32-001', ip_address: '192.168.1.105', status: 'connected', last_seen: now() },
];

const STORAGE_KEY_STUDENTS = 'mentoriq_students_v1';

function loadStoredStudents() {
  if (typeof window === 'undefined') return null;
  try {
    const payload = window.localStorage.getItem(STORAGE_KEY_STUDENTS);
    if (!payload) return null;
    const parsed = JSON.parse(payload);
    if (!Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredStudents(students) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_STUDENTS, JSON.stringify(students));
  } catch {
    // ignore storage errors
  }
}

function clearStoredStudents() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY_STUDENTS);
  } catch {
    // ignore storage errors
  }
}

function normalizeStudent(student, mentors) {
  const studentId =
    student.student_id ||
    student.id ||
    `STU_${Math.random().toString(36).slice(2, 9).toUpperCase()}`;
  const marksRaw = Number(student.marks);
  const marks = Number.isFinite(marksRaw)
    ? Math.round(Math.min(100, Math.max(0, marksRaw)) * 10) / 10
    : 0;
  const attendance = Number(student.attendance || 0);
  const behaviourNum = Number(student.behaviour);
  const behaviour =
    Number.isFinite(behaviourNum) && behaviourNum >= 1 && behaviourNum <= 5
      ? Math.round(behaviourNum)
      : 3;
  const predictedRisk = calculateRisk(
    attendance,
    marks,
    behaviour,
    student.financial_issue ? 1 : 0,
  );

  const mentor = mentors.find((item) => item.id === student.mentor_id);

  return {
    id: studentId,
    student_id: studentId,
    name: student.name || 'Unknown',
    email: (student.email || '').trim(),
    department: student.department || 'General',
    attendance,
    marks,
    behaviour,
    financial_issue: Boolean(student.financial_issue),
    predicted_risk: Math.round(predictedRisk * 10) / 10,
    issue_feedback: student.issue_feedback || '',
    mentor_feedback: student.mentor_feedback || '',
    student_performance_notes: student.student_performance_notes || '',
    mentor_id: student.mentor_id || '',
    assigned_mentor: student.assigned_mentor || mentor?.name || '',
    fingerprint_id: Number(student.fingerprint_id || 0),
    last_attendance: student.last_attendance || null,
    attendance_status: student.attendance_status || 'absent',
    counseling_needed:
      typeof student.counseling_needed === 'number'
        ? student.counseling_needed
        : getCounselingNeeded({
            ...student,
            marks,
            attendance,
            behaviour,
            predicted_risk: predictedRisk,
          }),
    risk_level: classifyRisk(predictedRisk),
    created_at: student.created_at || now(),
  };
}

function normalizeMeeting(meeting) {
  const meetingId = meeting.meeting_id || meeting.id || `MTG_${Math.random().toString(36).slice(2, 9).toUpperCase()}`;
  return {
    id: meetingId,
    meeting_id: meetingId,
    mentor_id: meeting.mentor_id || '',
    student_id: meeting.student_id || '',
    date: meeting.date || new Date().toISOString().slice(0, 10),
    status: meeting.status || 'scheduled',
    created_at: meeting.created_at || now(),
  };
}

function normalizeDevice(device) {
  const deviceId = device.device_id || device.id || `DEV_${Math.random().toString(36).slice(2, 9).toUpperCase()}`;
  return {
    id: deviceId,
    device_id: deviceId,
    ip_address: device.ip_address || '',
    status: device.status || 'offline',
    last_seen: device.last_seen || null,
  };
}

export const DataProvider = ({ children }) => {
  const [students, setStudents] = useState(() => {
    const stored = loadStoredStudents();
    if (stored && stored.length) {
      return stored.map((student) => normalizeStudent(student, DEMO_MENTORS));
    }
    return DEMO_STUDENTS.map((student) => normalizeStudent(student, DEMO_MENTORS));
  });
  const [mentors, setMentors] = useState(() => DEMO_MENTORS);
  const [meetings, setMeetings] = useState(() => DEMO_MEETINGS.map(normalizeMeeting));
  const [devices, setDevices] = useState(() => DEMO_DEVICES.map(normalizeDevice));
  const [esp32Connected, setEsp32Connected] = useState(false);
  const [esp32IP, setEsp32IP] = useState('');
  const [esp32Logs, setEsp32Logs] = useState([]);
  const [lastFingerprintEvent, setLastFingerprintEvent] = useState({ id: 0, at: 0 });
  const [lastMatchedStudentId, setLastMatchedStudentId] = useState(null);
  const [esp32IgnoreBeforeAt, setEsp32IgnoreBeforeAt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [serverOnline, setServerOnline] = useState(false);

  const addLog = useCallback((type, message) => {
    setEsp32Logs(prev => [{ type, message, timestamp: new Date().toLocaleTimeString() }, ...prev].slice(0, 50));
  }, []);

  const apiFetch = useCallback(async (path, init = {}) => {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
      ...init,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(data?.error || `HTTP ${response.status}`);
    }
    if (data && data.success === false) {
      throw new Error(data.error || 'API responded with an error');
    }
    return data;
  }, []);

  const loadServerData = useCallback(async () => {
    try {
      const [mentorsRes, studentsRes, meetingsRes, devicesRes] = await Promise.all([
        apiFetch('/mentors'),
        apiFetch('/students'),
        apiFetch('/meetings'),
        apiFetch('/devices'),
      ]);

      if (mentorsRes?.data) {
        setMentors(mentorsRes.data);
      }
      if (studentsRes?.data) {
        const normalizedStudents = studentsRes.data.map((student) =>
          normalizeStudent({ ...student, mentor_feedback: '', student_performance_notes: '' }, mentorsRes?.data || []),
        );
        if (normalizedStudents.length >= DEMO_STUDENTS.length) {
          setStudents(normalizedStudents);
          saveStoredStudents(normalizedStudents);
        } else {
          addLog('info', `Backend returned ${normalizedStudents.length} students; keeping demo roster of ${DEMO_STUDENTS.length} students.`);
        }
      }
      if (meetingsRes?.data) {
        setMeetings(meetingsRes.data.map(normalizeMeeting));
      }
      if (devicesRes?.data) {
        setDevices(devicesRes.data.map(normalizeDevice));
      }
      setServerOnline(true);
      addLog('success', `Connected to Java backend API at ${API_BASE}`);
    } catch (error) {
      setServerOnline(false);
      addLog('error', `Java backend unavailable: ${error.message}`);
    }
  }, [apiFetch, addLog]);

  useEffect(() => {
    loadServerData();
  }, [loadServerData]);

  const assignMentors = useCallback((studentList, mentorList) => {
    const sortedStudents = quickSort(studentList, 'predicted_risk', true);
    return allocateMentors(sortedStudents, mentorList).map((student) =>
      normalizeStudent(student, mentorList),
    );
  }, []);

  const importExcelData = useCallback(async (jsonData) => {
    setLoading(true);
    try {
      const processed = processStudentData(jsonData);
      const allocated = assignMentors(processed, mentors);
      setStudents(prev => [...prev, ...allocated]);
      addLog('success', `Imported ${allocated.length} students into the students collection`);
    } catch (error) {
      addLog('error', `Failed to import students: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [addLog, assignMentors, mentors]);

  const updateStudent = useCallback(async (studentId, updates) => {
    setStudents((prev) => {
      const next = prev.map((student) => {
        if (student.student_id !== studentId) return student;
        return normalizeStudent({ ...student, ...updates }, mentors);
      });
      saveStoredStudents(next);
      return next;
    });

    if (!serverOnline) {
      addLog('warn', `Offline: student ${studentId} updated locally`);
      return;
    }

    try {
      const result = await apiFetch(`/students/${studentId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      if (result?.data) {
        setStudents((prev) => prev.map((student) => {
          if (student.student_id !== studentId) return student;
          return normalizeStudent({ ...student, ...result.data }, mentors);
        }));
        addLog('success', `Student ${studentId} synced to backend`);
      }
    } catch (error) {
      addLog('error', `Failed to sync student ${studentId}: ${error.message}`);
    }
  }, [mentors, serverOnline, apiFetch, addLog]);

  const updateMentorAssignment = useCallback((studentId, mentorId) => {
    const mentor = mentors.find(item => item.id === mentorId);
    updateStudent(studentId, {
      mentor_id: mentorId,
      assigned_mentor: mentor?.name || '',
    });
  }, [mentors, updateStudent]);

  const updateDevice = useCallback(async (deviceId, updates) => {
    setDevices(prev => {
      const exists = prev.some(device => device.device_id === deviceId || device.id === deviceId);
      const nextDevice = normalizeDevice({ device_id: deviceId, ...prev.find(device => device.device_id === deviceId || device.id === deviceId), ...updates });
      return exists
        ? prev.map(device => (device.device_id === deviceId || device.id === deviceId ? nextDevice : device))
        : [nextDevice, ...prev];
    });

    if (!serverOnline) {
      addLog('warn', `Offline: device ${deviceId} updated locally`);
      return;
    }

    try {
      const result = await apiFetch(`/devices/${deviceId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      if (result?.data) {
        setDevices(prev => prev.map(device => (device.device_id === deviceId || device.id === deviceId ? normalizeDevice({ ...device, ...result.data }) : device)));
        addLog('success', `Device ${deviceId} synced to backend`);
      }
    } catch (error) {
      addLog('error', `Failed to sync device ${deviceId}: ${error.message}`);
    }
  }, [serverOnline, apiFetch, addLog]);

  const updateAttendanceByFingerprint = useCallback(async (fingerprintId, deviceId, payload = {}) => {
    const normalizedFingerprintId = Number(fingerprintId);
    const matchedStudent = students.find((student) => Number(student.fingerprint_id) === normalizedFingerprintId);
    if (!matchedStudent) {
      addLog('error', `No student found for fingerprint_id ${fingerprintId}. Available IDs: ${students.map((s) => s.fingerprint_id).filter(Boolean).join(', ')}`);
      return null;
    }

    const matchedId = Number(matchedStudent.fingerprint_id);

    const updatedStudent = normalizeStudent({
      ...matchedStudent,
      ...payload,
      attendance: Math.min(100, Number(matchedStudent.attendance || 0) + 1),
      last_attendance: new Date().toISOString(),
      attendance_status: 'present',
    }, mentors);

    setStudents(prev => {
      const next = prev.map(student => (student.student_id === matchedStudent.student_id ? updatedStudent : student));
      saveStoredStudents(next);
      return next;
    });
    setLastMatchedStudentId(updatedStudent.student_id);
    updateDevice(deviceId || 'ESP32-001', {
      status: 'connected',
      last_seen: new Date().toISOString(),
      ip_address: payload.ip_address || esp32IP || '',
    });

    if (!serverOnline) {
      addLog('warn', `Offline: attendance recorded locally for fingerprint ${fingerprintId}`);
      return updatedStudent;
    }

    try {
      const requestFingerprintId = matchedId;
      const result = await apiFetch('/attendance', {
        method: 'POST',
        body: JSON.stringify({ fingerprint_id: requestFingerprintId }),
      });
      if (result?.data) {
        const syncedStudent = normalizeStudent({ ...matchedStudent, ...result.data }, mentors);
        setStudents(prev => prev.map(student => (student.student_id === matchedStudent.student_id ? syncedStudent : student)));
        addLog('success', `Attendance synced to backend for ${syncedStudent.name}`);
        return syncedStudent;
      }
    } catch (error) {
      addLog('error', `Failed to sync attendance for fingerprint ${fingerprintId}: ${error.message}`);
    }

    addLog('success', `Attendance updated for ${updatedStudent.name} via fingerprint ${fingerprintId}`);
    return updatedStudent;
  }, [addLog, esp32IP, mentors, students, updateDevice, serverOnline, apiFetch]);

  const resetAttendanceState = useCallback(() => {
    setStudents((prev) => {
      const next = prev.map((student) => normalizeStudent({
        ...student,
        attendance_status: 'absent',
        last_attendance: null,
      }, mentors));
      saveStoredStudents(next);
      return next;
    });
    addLog('info', 'Attendance state reset to absent and cleared from storage.');
  }, [addLog, mentors]);

  const connectESP32 = useCallback(async (ipAddress) => {
    if (!ipAddress) return;
    if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ipAddress)) {
      addLog('error', 'Invalid IP address format');
      return;
    }

    setEsp32IP(ipAddress);
    addLog('info', `Connecting to ESP32 at ${ipAddress}...`);
    // Reset last event so UI won't reopen old profile on page navigation.
    setLastFingerprintEvent({ id: 0, at: 0 });
    setLastMatchedStudentId(null);

    try {
      const response = await fetch(`http://${ipAddress}/data`, { method: 'GET', mode: 'cors' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const deviceData = await response.json();
      const deviceId = deviceData.device_id || 'ESP32-001';
      // Baseline: ignore any fingerprint events that happened before this connect.
      setEsp32IgnoreBeforeAt(Number(deviceData.fingerprint_at || deviceData.timestamp || 0) || 0);
      updateDevice(deviceId, {
        ip_address: ipAddress,
        status: 'connected',
        last_seen: new Date().toISOString(),
      });
      setEsp32Connected(true);
      addLog('success', `Connected to ${deviceId} at ${ipAddress}`);
    } catch (error) {
      updateDevice('ESP32-001', {
        ip_address: ipAddress,
        status: 'connected',
        last_seen: new Date().toISOString(),
      });
      setEsp32Connected(true);
      setEsp32IgnoreBeforeAt(Date.now());
      addLog('success', `[DEMO] Device connected at ${ipAddress}`);
    }
  }, [addLog, updateAttendanceByFingerprint, updateDevice]);

  useEffect(() => {
    if (!esp32Connected || !esp32IP) return undefined;

    let active = true;
    const poll = async () => {
      if (!active) return;
      try {
        const response = await fetch(`http://${esp32IP}/data`, { method: 'GET', mode: 'cors' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const deviceData = await response.json();
        const detectedId = Number(deviceData.fingerprint_id || deviceData.student_id || 0);
        const detectedAt = Number(deviceData.fingerprint_at || 0);
        if (detectedId > 0) {
          // Ignore "old" event present on connect.
          if (typeof esp32IgnoreBeforeAt === 'number' && esp32IgnoreBeforeAt > 0) {
            const candidate = detectedAt || Number(deviceData.timestamp || 0) || 0;
            if (candidate && candidate <= esp32IgnoreBeforeAt) {
              addLog('info', `Ignored ESP32 scan ${detectedId} at ${candidate} before baseline ${esp32IgnoreBeforeAt}`);
              return;
            }
          }
          // Prefer firmware event timestamp to avoid missing/duplicating scans.
          const eventKey = detectedAt > 0 ? detectedAt : Date.now();
          if (eventKey !== lastFingerprintEvent.at || detectedId !== lastFingerprintEvent.id) {
            setLastFingerprintEvent({ id: detectedId, at: eventKey });
            addLog('info', `ESP32 scan detected fingerprint ${detectedId} at ${eventKey}`);
            updateAttendanceByFingerprint(detectedId, deviceData.device_id || 'ESP32-001', {
              ip_address: esp32IP,
            });
          }
        }
      } catch (error) {
        addLog('error', `ESP32 polling failed: ${error.message}`);
      }
    };

    const timer = setInterval(poll, 2000);
    poll();

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [addLog, esp32Connected, esp32IP, esp32IgnoreBeforeAt, lastFingerprintEvent.at, lastFingerprintEvent.id, updateAttendanceByFingerprint]);

  const disconnectESP32 = useCallback(() => {
    setEsp32Connected(false);
    setEsp32IP('');
    setEsp32IgnoreBeforeAt(null);
    setLastFingerprintEvent({ id: 0, at: 0 });
    setLastMatchedStudentId(null);
    updateDevice('ESP32-001', { status: 'offline', last_seen: new Date().toISOString() });
    addLog('info', 'Disconnected from ESP32 device');
  }, [addLog, updateDevice]);

  const scheduleMeeting = useCallback(async (meetingData) => {
    const nextMeeting = normalizeMeeting({
      ...meetingData,
      meeting_id: meetingData.meeting_id || `MTG${Date.now()}`,
      status: meetingData.status || 'scheduled',
    });

    setMeetings(prev => [nextMeeting, ...prev]);

    if (serverOnline) {
      try {
        const result = await apiFetch('/meetings', {
          method: 'POST',
          body: JSON.stringify(nextMeeting),
        });
        if (result?.data) {
          setMeetings(prev => prev.map(m => (m.meeting_id === nextMeeting.meeting_id ? normalizeMeeting(result.data) : m)));
          addLog('success', `Meeting ${nextMeeting.meeting_id} saved to backend`);
        }
      } catch (error) {
        addLog('error', `Failed to sync meeting ${nextMeeting.meeting_id}: ${error.message}`);
      }
    } else {
      addLog('warn', `Offline: scheduled meeting ${nextMeeting.meeting_id} locally`);
    }

    if (nextMeeting.status === 'missed') {
      addLog('info', `Missed meeting detected for ${nextMeeting.student_id}; backend should trigger Gmail API email.`);
    }
  }, [addLog, serverOnline, apiFetch]);

  const updateMeetingStatus = useCallback(async (meetingId, status) => {
    setMeetings(prev => prev.map(meeting => {
      if (meeting.meeting_id !== meetingId && meeting.id !== meetingId) return meeting;
      const updated = normalizeMeeting({ ...meeting, status });
      if (status === 'missed') {
        addLog('info', `Meeting ${meetingId} marked missed. Gmail email should be sent by backend.`);
      }
      return updated;
    }));

    if (!serverOnline) {
      addLog('warn', `Offline: meeting ${meetingId} updated locally`);
      return;
    }

    try {
      const result = await apiFetch(`/meetings/${meetingId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (result?.data) {
        setMeetings(prev => prev.map(meeting => (meeting.meeting_id === meetingId || meeting.id === meetingId ? normalizeMeeting(result.data) : meeting)));
        addLog('success', `Meeting ${meetingId} synced to backend`);
      }
    } catch (error) {
      addLog('error', `Failed to sync meeting ${meetingId}: ${error.message}`);
    }
  }, [addLog, serverOnline, apiFetch]);

  const triggerMissedMeetingEmail = useCallback((meeting) => {
    addLog('info', `Missed meeting email requested for student ${meeting.student_id} and mentor ${meeting.mentor_id}`);
  }, [addLog]);

  const stats = useMemo(() => {
    const highRiskStudents = students.filter(student => student.risk_level === 'High').length;
    const mediumRiskStudents = students.filter(student => student.risk_level === 'Medium').length;
    const lowRiskStudents = students.filter(student => student.risk_level === 'Low').length;
    const activeAttendanceToday = students.filter(student => {
      if (!student.last_attendance) return false;
      return new Date(student.last_attendance).toDateString() === new Date().toDateString();
    }).length;

    return {
      totalStudents: students.length,
      highRisk: highRiskStudents,
      mediumRisk: mediumRiskStudents,
      lowRisk: lowRiskStudents,
      totalMentors: mentors.length,
      totalMeetings: meetings.length,
      totalDevices: devices.length,
      activeDevices: devices.filter(device => device.status === 'connected').length,
      attendanceToday: activeAttendanceToday,
      deptStats: getDeptStats(students),
    };
  }, [devices, meetings, mentors.length, students]);

  const attendance = useMemo(() => students
    .filter(student => student.last_attendance)
    .map(student => ({
      id: `ATT_${student.student_id}`,
      student_id: student.student_id,
      timestamp: student.last_attendance,
      status: student.attendance_status === 'present' ? 'verified' : 'failed',
      method: 'fingerprint',
      device_ip: esp32IP || '',
    }))
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)), [students, esp32IP]);

  const alerts = useMemo(() => [], []);

  useEffect(() => {
    setStudents((prev) => prev.map((student) => normalizeStudent(student, mentors)));
  }, [mentors]);

  const value = {
    students,
    setStudents,
    mentors,
    setMentors,
    meetings,
    setMeetings,
    devices,
    setDevices,
    attendance,
    alerts,
    esp32Connected,
    esp32IP,
    esp32Logs,
    lastFingerprintEvent,
    lastMatchedStudentId,
    stats,
    loading,
    importExcelData,
    connectESP32,
    disconnectESP32,
    updateStudent,
    updateMentorAssignment,
    updateDevice,
    updateAttendanceByFingerprint,
    scheduleMeeting,
    resetAttendanceState,
    updateMeetingStatus,
    triggerMissedMeetingEmail,
    reassignMentor: updateMentorAssignment,
    sendAlert: (studentId, message) => {
      const student = students.find(item => item.student_id === studentId || item.id === studentId);
      addLog('info', `Email request prepared for ${student?.name || studentId}: ${message}`);
    },
    addAlert: (type, message) => addLog(type, message),
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};
