package com.studyshare.controller;

import com.studyshare.dto.BookmarkRequest;
import com.studyshare.dto.ResourceResponse;
import com.studyshare.service.BookmarkService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bookmarks")
public class BookmarkController {

    private final BookmarkService bookmarkService;

    public BookmarkController(BookmarkService bookmarkService) {
        this.bookmarkService = bookmarkService;
    }

    @PostMapping
    public ResponseEntity<Map<String, String>> add(@Valid @RequestBody BookmarkRequest request,
                                                    @AuthenticationPrincipal UserDetails userDetails) {
        bookmarkService.add(request.getResourceId(), userDetails.getUsername());
        return ResponseEntity.ok(Map.of("message", "Bookmarked"));
    }

    @DeleteMapping("/{resourceId}")
    public ResponseEntity<Map<String, String>> remove(@PathVariable Long resourceId,
                                                       @AuthenticationPrincipal UserDetails userDetails) {
        bookmarkService.remove(resourceId, userDetails.getUsername());
        return ResponseEntity.ok(Map.of("message", "Bookmark removed"));
    }

    @GetMapping
    public ResponseEntity<List<ResourceResponse>> list(@AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(bookmarkService.list(userDetails.getUsername()));
    }

    @GetMapping("/{resourceId}/exists")
    public ResponseEntity<Map<String, Boolean>> hasBookmarked(@PathVariable Long resourceId,
                                                               @AuthenticationPrincipal UserDetails userDetails) {
        boolean bookmarked = bookmarkService.hasBookmarked(resourceId, userDetails.getUsername());
        return ResponseEntity.ok(Map.of("bookmarked", bookmarked));
    }
}
