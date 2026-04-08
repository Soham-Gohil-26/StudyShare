package com.studyshare.controller;

import com.studyshare.dto.*;
import com.studyshare.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> update(@PathVariable Long id,
                                                @Valid @RequestBody UserUpdateRequest request,
                                                @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(userService.update(id, request, userDetails.getUsername()));
    }

    @PostMapping("/{id}/avatar")
    public ResponseEntity<Map<String, String>> uploadAvatar(@PathVariable Long id,
                                                             @RequestParam("avatar") MultipartFile file,
                                                             @AuthenticationPrincipal UserDetails userDetails) {
        String avatarUrl = userService.uploadAvatar(id, file, userDetails.getUsername());
        return ResponseEntity.ok(Map.of("avatarUrl", avatarUrl));
    }

    @PutMapping("/{id}/password")
    public ResponseEntity<Map<String, String>> changePassword(@PathVariable Long id,
                                                               @Valid @RequestBody ChangePasswordRequest request,
                                                               @AuthenticationPrincipal UserDetails userDetails) {
        userService.changePassword(id, request, userDetails.getUsername());
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @GetMapping("/{id}/stats")
    public ResponseEntity<UserResponse> getStats(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getStats(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id,
                                        @AuthenticationPrincipal UserDetails userDetails) {
        userService.delete(id, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }
}
