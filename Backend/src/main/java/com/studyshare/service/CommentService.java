package com.studyshare.service;

import com.studyshare.dto.CommentResponse;
import com.studyshare.exception.*;
import com.studyshare.model.*;
import com.studyshare.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final ResourceRepository resourceRepository;
    private final UserRepository userRepository;

    public CommentService(CommentRepository commentRepository,
                          ResourceRepository resourceRepository,
                          UserRepository userRepository) {
        this.commentRepository = commentRepository;
        this.resourceRepository = resourceRepository;
        this.userRepository = userRepository;
    }

    public List<CommentResponse> listByResource(Long resourceId) {
        return commentRepository.findByResourceIdOrderByCreatedAtDesc(resourceId).stream()
                .map(CommentResponse::from)
                .toList();
    }

    @Transactional
    public CommentResponse add(Long resourceId, String text, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Resource resource = resourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found."));

        Comment comment = Comment.builder()
                .text(text)
                .user(user)
                .resource(resource)
                .build();

        comment = commentRepository.save(comment);
        return CommentResponse.from(comment);
    }

    @Transactional
    public void delete(Long resourceId, Long commentId, String email) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found."));

        if (!comment.getResource().getId().equals(resourceId)) {
            throw new BadRequestException("Comment does not belong to this resource.");
        }

        if (!comment.getUser().getEmail().equals(email)) {
            throw new ForbiddenException("You can only delete your own comments.");
        }

        commentRepository.delete(comment);
    }
}
