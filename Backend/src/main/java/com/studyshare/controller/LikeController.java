package com.studyshare.controller;

import com.studyshare.service.LikeService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/resources/{resourceId}/likes")
public class LikeController {

    private final LikeService likeService;

    public LikeController(LikeService likeService) {
        this.likeService = likeService;
    }

    @PostMapping
    public ResponseEntity<Map<String, String>> like(@PathVariable Long resourceId,
                                                     @AuthenticationPrincipal UserDetails userDetails) {
        likeService.like(resourceId, userDetails.getUsername());
        return ResponseEntity.ok(Map.of("message", "Liked"));
    }

    @DeleteMapping
    public ResponseEntity<Map<String, String>> unlike(@PathVariable Long resourceId,
                                                       @AuthenticationPrincipal UserDetails userDetails) {
        likeService.unlike(resourceId, userDetails.getUsername());
        return ResponseEntity.ok(Map.of("message", "Unliked"));
    }

    @GetMapping("/count")
    public ResponseEntity<Map<String, Long>> count(@PathVariable Long resourceId) {
        return ResponseEntity.ok(Map.of("count", likeService.getCount(resourceId)));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Boolean>> hasLiked(@PathVariable Long resourceId,
                                                          @AuthenticationPrincipal UserDetails userDetails) {
        boolean liked = likeService.hasLiked(resourceId, userDetails.getUsername());
        return ResponseEntity.ok(Map.of("liked", liked));
    }
}
