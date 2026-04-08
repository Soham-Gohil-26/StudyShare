package com.studyshare.controller;

import com.studyshare.dto.CommentRequest;
import com.studyshare.dto.CommentResponse;
import com.studyshare.service.CommentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/resources/{resourceId}/comments")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @GetMapping
    public ResponseEntity<List<CommentResponse>> list(@PathVariable Long resourceId) {
        return ResponseEntity.ok(commentService.listByResource(resourceId));
    }

    @PostMapping
    public ResponseEntity<CommentResponse> add(@PathVariable Long resourceId,
                                                @Valid @RequestBody CommentRequest request,
                                                @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(commentService.add(resourceId, request.getText(), userDetails.getUsername()));
    }

    @DeleteMapping("/{commentId}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long resourceId,
                                                       @PathVariable Long commentId,
                                                       @AuthenticationPrincipal UserDetails userDetails) {
        commentService.delete(resourceId, commentId, userDetails.getUsername());
        return ResponseEntity.ok(Map.of("message", "Comment deleted"));
    }
}
