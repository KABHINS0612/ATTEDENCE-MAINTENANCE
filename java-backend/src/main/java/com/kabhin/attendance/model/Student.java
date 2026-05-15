package com.kabhin.attendance.model;

public record Student(
        String id,
        String student_id,
        String name,
        String department,
        int attendance,
        int marks,
        int behaviour,
        boolean financial_issue,
        String issue_feedback,
        String mentor_id,
        Integer fingerprint_id,
        String last_attendance,
        String attendance_status,
        double predicted_risk,
        String risk_level,
        String created_at
) {}
