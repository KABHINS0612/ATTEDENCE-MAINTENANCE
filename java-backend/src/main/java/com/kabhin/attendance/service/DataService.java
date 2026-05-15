package com.kabhin.attendance.service;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

import org.springframework.stereotype.Service;

import com.kabhin.attendance.model.Device;
import com.kabhin.attendance.model.Meeting;
import com.kabhin.attendance.model.Mentor;
import com.kabhin.attendance.model.Student;

@Service
public class DataService {

    private final List<Student> students = new CopyOnWriteArrayList<>(createDemoStudents());
    private final List<Mentor> mentors = new CopyOnWriteArrayList<>(createDemoMentors());
    private final List<Meeting> meetings = new CopyOnWriteArrayList<>(createDemoMeetings());
    private final List<Device> devices = new CopyOnWriteArrayList<>(createDemoDevices());

    private static final DateTimeFormatter ISO_FORMAT = DateTimeFormatter.ISO_INSTANT.withZone(ZoneId.of("UTC"));

    public List<Student> getStudents() {
        List<Student> sorted = new ArrayList<>(students);
        sorted.sort(Comparator.comparingDouble(Student::predicted_risk).reversed());
        return sorted;
    }

    public List<Mentor> getMentors() {
        return new ArrayList<>(mentors);
    }

    public List<Meeting> getMeetings() {
        return new ArrayList<>(meetings);
    }

    public List<Device> getDevices() {
        return new ArrayList<>(devices);
    }

    public Student addStudent(Student student) {
        Student normalized = normalizeStudent(student);
        students.add(normalized);
        return normalized;
    }

    public Student updateStudent(String id, Map<String, Object> updates) {
        Optional<Student> existing = students.stream()
                .filter(s -> s.student_id().equals(id) || s.id().equals(id))
                .findFirst();
        if (existing.isEmpty()) {
            return null;
        }
        Student updated = buildUpdatedStudent(existing.get(), updates);
        students.remove(existing.get());
        students.add(updated);
        return updated;
    }

    public Mentor addMentor(Mentor mentor) {
        String mentorId = mentor.mentor_id() != null ? mentor.mentor_id() : "M_" + randomId();
        Mentor normalized = new Mentor(mentorId, mentorId, mentor.name(), mentor.department(), mentor.email(), mentor.specialization());
        mentors.add(normalized);
        return normalized;
    }

    public Meeting addMeeting(Meeting meeting) {
        String meetingId = meeting.meeting_id() != null ? meeting.meeting_id() : "MTG_" + randomId();
        Meeting normalized = new Meeting(meetingId, meetingId, meeting.mentor_id(), meeting.student_id(), meeting.date(), meeting.status() != null ? meeting.status() : "scheduled", meeting.created_at() != null ? meeting.created_at() : now());
        meetings.add(normalized);
        return normalized;
    }

    public Meeting updateMeeting(String id, Map<String, Object> updates) {
        Optional<Meeting> existing = meetings.stream()
                .filter(m -> m.meeting_id().equals(id) || m.id().equals(id))
                .findFirst();
        if (existing.isEmpty()) {
            return null;
        }
        Meeting updated = buildUpdatedMeeting(existing.get(), updates);
        meetings.remove(existing.get());
        meetings.add(updated);
        return updated;
    }

    public Device addDevice(Device device) {
        String deviceId = device.device_id() != null ? device.device_id() : "DEV_" + randomId();
        Device normalized = new Device(deviceId, deviceId, device.ip_address(), device.status() != null ? device.status() : "offline", device.last_seen());
        devices.add(normalized);
        return normalized;
    }

    public Device updateDevice(String id, Map<String, Object> updates) {
        Optional<Device> existing = devices.stream()
                .filter(d -> d.device_id().equals(id) || d.id().equals(id))
                .findFirst();
        if (existing.isEmpty()) {
            return null;
        }
        Device updated = buildUpdatedDevice(existing.get(), updates);
        devices.remove(existing.get());
        devices.add(updated);
        return updated;
    }

    public Student markAttendance(Map<String, Object> body) {
        Object studentIdObj = body.get("student_id");
        Object fingerprintIdObj = body.get("fingerprint_id");
        Optional<Student> existing = students.stream()
                .filter(s -> studentIdObj != null && (s.student_id().equals(studentIdObj.toString()) || s.id().equals(studentIdObj.toString()))
                        || fingerprintIdObj != null && s.fingerprint_id() != null && s.fingerprint_id().equals(toInteger(fingerprintIdObj)))
                .findFirst();
        if (existing.isEmpty()) {
            return null;
        }
        Student student = existing.get();
        Student updated = new Student(
                student.id(),
                student.student_id(),
                student.name(),
                student.department(),
                Math.min(100, student.attendance() + 1),
                student.marks(),
                student.behaviour(),
                student.financial_issue(),
                student.issue_feedback(),
                student.mentor_id(),
                student.fingerprint_id(),
                now(),
                "present",
                calculateRisk(Math.min(100, student.attendance() + 1), student.marks(), student.behaviour(), student.financial_issue()),
                classifyRisk(calculateRisk(Math.min(100, student.attendance() + 1), student.marks(), student.behaviour(), student.financial_issue())),
                student.created_at()
        );
        students.remove(student);
        students.add(updated);
        return updated;
    }

    private Student buildUpdatedStudent(Student existing, Map<String, Object> updates) {
        String name = getString(updates, "name", existing.name());
        String department = getString(updates, "department", existing.department());
        int attendance = getInt(updates, "attendance", existing.attendance());
        int marks = getInt(updates, "marks", existing.marks());
        int behaviour = getInt(updates, "behaviour", existing.behaviour());
        boolean financialIssue = getBoolean(updates, "financial_issue", existing.financial_issue());
        String issueFeedback = getString(updates, "issue_feedback", existing.issue_feedback());
        String mentorId = getString(updates, "mentor_id", existing.mentor_id());
        Integer fingerprintId = updates.containsKey("fingerprint_id") ? toInteger(updates.get("fingerprint_id")) : existing.fingerprint_id();
        String lastAttendance = getString(updates, "last_attendance", existing.last_attendance());
        String attendanceStatus = getString(updates, "attendance_status", existing.attendance_status());
        if (attendanceStatus.isBlank()) {
            attendanceStatus = existing.attendance_status();
        }

        return new Student(
                existing.id(),
                existing.student_id(),
                name,
                department,
                attendance,
                marks,
                behaviour,
                financialIssue,
                issueFeedback,
                mentorId,
                fingerprintId,
                lastAttendance,
                attendanceStatus,
                calculateRisk(attendance, marks, behaviour, financialIssue),
                classifyRisk(calculateRisk(attendance, marks, behaviour, financialIssue)),
                existing.created_at()
        );
    }

    private Meeting buildUpdatedMeeting(Meeting existing, Map<String, Object> updates) {
        String mentorId = getString(updates, "mentor_id", existing.mentor_id());
        String studentId = getString(updates, "student_id", existing.student_id());
        String date = getString(updates, "date", existing.date());
        String status = getString(updates, "status", existing.status());
        return new Meeting(existing.id(), existing.meeting_id(), mentorId, studentId, date, status, existing.created_at());
    }

    private Device buildUpdatedDevice(Device existing, Map<String, Object> updates) {
        String ipAddress = getString(updates, "ip_address", existing.ip_address());
        String status = getString(updates, "status", existing.status());
        String lastSeen = getString(updates, "last_seen", existing.last_seen());
        return new Device(existing.id(), existing.device_id(), ipAddress, status, lastSeen);
    }

    private Student normalizeStudent(Student student) {
        String id = student.student_id() != null ? student.student_id() : student.id() != null ? student.id() : "STU_" + randomId();
        double risk = calculateRisk(student.attendance(), student.marks(), student.behaviour(), student.financial_issue());
        String riskLevel = classifyRisk(risk);
        String createdAt = student.created_at() != null ? student.created_at() : now();
        return new Student(
                id,
                id,
                student.name(),
                student.department(),
                student.attendance(),
                student.marks(),
                student.behaviour(),
                student.financial_issue(),
                student.issue_feedback(),
                student.mentor_id(),
                student.fingerprint_id(),
                student.last_attendance(),
                student.attendance_status(),
                risk,
                riskLevel,
                createdAt
        );
    }

    private List<Student> createDemoStudents() {
        return List.of(
                new Student("STU001", "STU001", "KAUSHIK KUMAR V", "CSE", 45, 38, 2, true, "Family financial crisis affecting studies", "M001", 1, null, "absent", calculateRisk(45, 38, 2, true), classifyRisk(calculateRisk(45, 38, 2, true)), now()),
                new Student("STU002", "STU002", "KARMUGILAN R", "CSE", 82, 78, 4, false, "", "M001", 2, null, "absent", calculateRisk(82, 78, 4, false), classifyRisk(calculateRisk(82, 78, 4, false)), now()),
                new Student("STU003", "STU003", "HARISH VISHWAK R K", "ECE", 60, 55, 3, false, "Health issues", "M002", 3, null, "absent", calculateRisk(60, 55, 3, false), classifyRisk(calculateRisk(60, 55, 3, false)), now()),
                new Student("STU004", "STU004", "KISHORE K", "ECE", 35, 30, 2, true, "Absenteeism and financial difficulties", "M002", 4, null, "absent", calculateRisk(35, 30, 2, true), classifyRisk(calculateRisk(35, 30, 2, true)), now()),
                new Student("STU005", "STU005", "KOWSHIK P", "MECH", 91, 88, 5, false, "", "M003", 5, null, "absent", calculateRisk(91, 88, 5, false), classifyRisk(calculateRisk(91, 88, 5, false)), now()),
                new Student("STU006", "STU006", "KARTHIKEYAN K", "MECH", 72, 65, 3, false, "", "M003", 6, null, "absent", calculateRisk(72, 65, 3, false), classifyRisk(calculateRisk(72, 65, 3, false)), now()),
                new Student("STU007", "STU007", "HARIHARAN L", "CSE", 50, 42, 2, true, "Part-time job affecting attendance", "M001", 7, null, "absent", calculateRisk(50, 42, 2, true), classifyRisk(calculateRisk(50, 42, 2, true)), now()),
                new Student("STU008", "STU008", "HARI KRISHNA K S", "ECE", 88, 82, 4, false, "", "M002", 8, null, "absent", calculateRisk(88, 82, 4, false), classifyRisk(calculateRisk(88, 82, 4, false)), now()),
                new Student("STU009", "STU009", "KABIL B", "CSE", 76, 71, 4, false, "", "M001", 9, null, "absent", calculateRisk(76, 71, 4, false), classifyRisk(calculateRisk(76, 71, 4, false)), now()),
                new Student("STU010", "STU010", "LOKESH KUMAR S", "ECE", 68, 62, 3, false, "", "M002", 10, null, "absent", calculateRisk(68, 62, 3, false), classifyRisk(calculateRisk(68, 62, 3, false)), now())
        );
    }

    private List<Mentor> createDemoMentors() {
        return List.of(
                new Mentor("M001", "M001", "Dr. Priya Sharma", "CSE", "priya.sharma@college.edu", "Machine Learning"),
                new Mentor("M002", "M002", "Prof. Ramesh Kumar", "ECE", "ramesh.kumar@college.edu", "VLSI Design"),
                new Mentor("M003", "M003", "Dr. Anita Singh", "MECH", "anita.singh@college.edu", "Thermal Engineering")
        );
    }

    private List<Meeting> createDemoMeetings() {
        return List.of(
                new Meeting("MTG001", "MTG001", "M001", "STU001", "2026-04-10", "scheduled", now()),
                new Meeting("MTG002", "MTG002", "M002", "STU003", "2026-04-09", "attended", now())
        );
    }

    private List<Device> createDemoDevices() {
        return List.of(new Device("ESP32-001", "ESP32-001", "192.168.1.105", "connected", now()));
    }

    private static String now() {
        return ISO_FORMAT.format(Instant.now());
    }

    private static String randomId() {
        return UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }

    private static int getInt(Map<String, Object> source, String key, int defaultValue) {
        Object value = source.get(key);
        if (value instanceof Number number) {
            return number.intValue();
        }
        if (value instanceof String s) {
            try {
                return Integer.parseInt(s);
            } catch (NumberFormatException ignored) {
            }
        }
        return defaultValue;
    }

    private static boolean getBoolean(Map<String, Object> source, String key, boolean defaultValue) {
        Object value = source.get(key);
        if (value instanceof Boolean bool) {
            return bool;
        }
        if (value instanceof String s) {
            return Boolean.parseBoolean(s);
        }
        return defaultValue;
    }

    private static String getString(Map<String, Object> source, String key, String defaultValue) {
        Object value = source.get(key);
        if (value == null) {
            return defaultValue;
        }
        return value.toString();
    }

    private static Integer toInteger(Object obj) {
        if (obj instanceof Number number) {
            return number.intValue();
        }
        if (obj instanceof String s) {
            try {
                return Integer.parseInt(s);
            } catch (NumberFormatException ignored) {
            }
        }
        return null;
    }

    private static int calculateRisk(int attendance, int marks, int behaviour, boolean financialIssue) {
        double normalizedBehaviour = ((behaviour - 1.0) / 4.0) * 100.0;
        double score = 100.0 - (0.4 * attendance) - (0.35 * marks) - (0.15 * normalizedBehaviour) + (0.1 * (financialIssue ? 50.0 : 0.0));
        return Math.max(0, Math.min(100, (int) Math.round(score * 10.0) / 10));
    }

    private static String classifyRisk(double score) {
        if (score >= 65) return "High";
        if (score >= 35) return "Medium";
        return "Low";
    }
}
