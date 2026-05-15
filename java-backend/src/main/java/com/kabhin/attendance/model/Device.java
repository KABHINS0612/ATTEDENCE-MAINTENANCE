package com.kabhin.attendance.model;

public record Device(
        String id,
        String device_id,
        String ip_address,
        String status,
        String last_seen
) {}
