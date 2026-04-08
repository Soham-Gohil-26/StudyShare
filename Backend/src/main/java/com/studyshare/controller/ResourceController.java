package com.studyshare.controller;

import com.studyshare.dto.ResourceResponse;
import com.studyshare.model.User;
import com.studyshare.repository.UserRepository;
import com.studyshare.service.ResourceService;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/resources")
public class ResourceController {

    private final ResourceService resourceService;
    private final UserRepository userRepository;

    public ResourceController(ResourceService resourceService, UserRepository userRepository) {
        this.resourceService = resourceService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<Page<ResourceResponse>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String subject,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Long uploaderId,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size,
            @AuthenticationPrincipal UserDetails userDetails) {

        Long currentUserId = getCurrentUserId(userDetails);
        return ResponseEntity.ok(resourceService.listResources(q, subject, type, year, uploaderId, sort, page, size, currentUserId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ResourceResponse> getById(@PathVariable Long id,
                                                     @AuthenticationPrincipal UserDetails userDetails) {
        Long currentUserId = getCurrentUserId(userDetails);
        return ResponseEntity.ok(resourceService.getById(id, currentUserId));
    }

    @PostMapping
    public ResponseEntity<ResourceResponse> upload(
            @RequestParam("title") String title,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam("type") String type,
            @RequestParam("subject") String subject,
            @RequestParam(value = "year", required = false) Integer year,
            @RequestParam(value = "tags", required = false) String tags,
            @RequestParam(value = "url", required = false) String url,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal UserDetails userDetails) {

        ResourceResponse response = resourceService.upload(title, description, type, subject, year, tags, url, file, userDetails.getUsername());
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id,
                                        @AuthenticationPrincipal UserDetails userDetails) {
        resourceService.delete(id, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/trending")
    public ResponseEntity<List<ResourceResponse>> trending(
            @RequestParam(defaultValue = "5") int limit) {
        return ResponseEntity.ok(resourceService.getTrending(limit));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Void> download(@PathVariable Long id) {
        resourceService.incrementDownload(id);
        // Redirect to actual file — client opens in new tab
        ResourceResponse resp = resourceService.getById(id, null);
        String fileUrl = resp.getFileUrl();
        if (fileUrl != null) {
            return ResponseEntity.status(302)
                    .header("Location", fileUrl)
                    .build();
        }
        return ResponseEntity.notFound().build();
    }

    private Long getCurrentUserId(UserDetails userDetails) {
        if (userDetails == null) return null;
        return userRepository.findByEmail(userDetails.getUsername())
                .map(User::getId)
                .orElse(null);
    }
}
