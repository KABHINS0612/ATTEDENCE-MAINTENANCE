package com.kabhin.attendance.model;

public record Meeting(
        String id,
        String meeting_id,
        String mentor_id,
        String student_id,
        String date,
        String status,
        String created_at
) {}
