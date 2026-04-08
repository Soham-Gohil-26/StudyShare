package com.studyshare.service;

import com.studyshare.exception.*;
import com.studyshare.model.*;
import com.studyshare.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LikeService {

    private final LikeRepository likeRepository;
    private final ResourceRepository resourceRepository;
    private final UserRepository userRepository;

    public LikeService(LikeRepository likeRepository,
                       ResourceRepository resourceRepository,
                       UserRepository userRepository) {
        this.likeRepository = likeRepository;
        this.resourceRepository = resourceRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void like(Long resourceId, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Resource resource = resourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found."));

        if (likeRepository.existsByUserIdAndResourceId(user.getId(), resourceId)) {
            throw new DuplicateException("You have already liked this resource.");
        }

        likeRepository.save(Like.builder().user(user).resource(resource).build());
    }

    @Transactional
    public void unlike(Long resourceId, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Like like = likeRepository.findByUserIdAndResourceId(user.getId(), resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Like not found."));

        likeRepository.delete(like);
    }

    public long getCount(Long resourceId) {
        return likeRepository.countByResourceId(resourceId);
    }

    public boolean hasLiked(Long resourceId, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return likeRepository.existsByUserIdAndResourceId(user.getId(), resourceId);
    }
}
