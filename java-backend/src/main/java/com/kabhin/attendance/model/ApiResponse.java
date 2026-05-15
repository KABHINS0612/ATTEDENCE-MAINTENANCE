package com.kabhin.attendance.model;

public record ApiResponse<T>(boolean success, int count, T data, String error) {
}
