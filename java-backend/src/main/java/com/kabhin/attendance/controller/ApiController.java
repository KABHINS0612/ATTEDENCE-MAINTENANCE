package com.kabhin.attendance.controller;

import com.kabhin.attendance.model.ApiResponse;
import com.kabhin.attendance.model.Device;
import com.kabhin.attendance.model.Meeting;
import com.kabhin.attendance.model.Mentor;
import com.kabhin.attendance.model.Student;
import com.kabhin.attendance.service.DataService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"})
public class ApiController {

    private final DataService dataService;

    public ApiController(DataService dataService) {
        this.dataService = dataService;
    }

    @GetMapping("/")
    public ApiResponse<Map<String, Object>> root() {
        return new ApiResponse<>(true, 0, Map.of(
                "service", "MentorIQ Java API",
                "status", "healthy",
                "endpoints", List.of("/students", "/mentors", "/meetings", "/devices", "/attendance")
        ), null);
    }

    @GetMapping("/students")
    public ApiResponse<List<Student>> allStudents() {
        List<Student> students = dataService.getStudents();
        return new ApiResponse<>(true, students.size(), students, null);
    }

    @PostMapping("/students")
    public ApiResponse<Student> createStudent(@RequestBody Student student) {
        Student created = dataService.addStudent(student);
        return new ApiResponse<>(true, 1, created, null);
    }

    @PatchMapping("/students/{id}")
    public ResponseEntity<ApiResponse<Student>> updateStudent(@PathVariable String id, @RequestBody Map<String, Object> updates) {
        Student updated = dataService.updateStudent(id, updates);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(new ApiResponse<>(true, 1, updated, null));
    }

    @GetMapping("/mentors")
    public ApiResponse<List<Mentor>> allMentors() {
        List<Mentor> mentors = dataService.getMentors();
        return new ApiResponse<>(true, mentors.size(), mentors, null);
    }

    @PostMapping("/mentors")
    public ApiResponse<Mentor> createMentor(@RequestBody Mentor mentor) {
        Mentor result = dataService.addMentor(mentor);
        return new ApiResponse<>(true, 1, result, null);
    }

    @GetMapping("/meetings")
    public ApiResponse<List<Meeting>> allMeetings() {
        List<Meeting> meetings = dataService.getMeetings();
        return new ApiResponse<>(true, meetings.size(), meetings, null);
    }

    @PostMapping("/meetings")
    public ApiResponse<Meeting> createMeeting(@RequestBody Meeting meeting) {
        Meeting result = dataService.addMeeting(meeting);
        return new ApiResponse<>(true, 1, result, null);
    }

    @PatchMapping("/meetings/{id}")
    public ResponseEntity<ApiResponse<Meeting>> updateMeeting(@PathVariable String id, @RequestBody Map<String, Object> updates) {
        Meeting updated = dataService.updateMeeting(id, updates);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(new ApiResponse<>(true, 1, updated, null));
    }

    @GetMapping("/devices")
    public ApiResponse<List<Device>> allDevices() {
        List<Device> devices = dataService.getDevices();
        return new ApiResponse<>(true, devices.size(), devices, null);
    }

    @PostMapping("/devices")
    public ApiResponse<Device> createDevice(@RequestBody Device device) {
        Device result = dataService.addDevice(device);
        return new ApiResponse<>(true, 1, result, null);
    }

    @PatchMapping("/devices/{id}")
    public ResponseEntity<ApiResponse<Device>> updateDevice(@PathVariable String id, @RequestBody Map<String, Object> updates) {
        Device updated = dataService.updateDevice(id, updates);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(new ApiResponse<>(true, 1, updated, null));
    }

    @PostMapping("/attendance")
    public ResponseEntity<ApiResponse<Student>> markAttendance(@RequestBody Map<String, Object> body) {
        Student updated = dataService.markAttendance(body);
        if (updated == null) {
            return ResponseEntity.status(404).body(new ApiResponse<>(false, 0, null, "Student not found"));
        }
        return ResponseEntity.ok(new ApiResponse<>(true, 1, updated, null));
    }
}
