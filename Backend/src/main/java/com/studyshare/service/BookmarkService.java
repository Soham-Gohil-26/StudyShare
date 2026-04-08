package com.studyshare.service;

import com.studyshare.dto.ResourceResponse;
import com.studyshare.exception.*;
import com.studyshare.model.*;
import com.studyshare.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class BookmarkService {

    private final BookmarkRepository bookmarkRepository;
    private final ResourceRepository resourceRepository;
    private final UserRepository userRepository;
    private final LikeRepository likeRepository;

    public BookmarkService(BookmarkRepository bookmarkRepository,
                           ResourceRepository resourceRepository,
                           UserRepository userRepository,
                           LikeRepository likeRepository) {
        this.bookmarkRepository = bookmarkRepository;
        this.resourceRepository = resourceRepository;
        this.userRepository = userRepository;
        this.likeRepository = likeRepository;
    }

    @Transactional
    public void add(Long resourceId, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Resource resource = resourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found."));

        if (bookmarkRepository.existsByUserIdAndResourceId(user.getId(), resourceId)) {
            throw new DuplicateException("You have already bookmarked this resource.");
        }

        bookmarkRepository.save(Bookmark.builder().user(user).resource(resource).build());
    }

    @Transactional
    public void remove(Long resourceId, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Bookmark bookmark = bookmarkRepository.findByUserIdAndResourceId(user.getId(), resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Bookmark not found."));

        bookmarkRepository.delete(bookmark);
    }

    public List<ResourceResponse> list(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        return bookmarkRepository.findByUserId(user.getId()).stream()
                .map(b -> {
                    Resource r = b.getResource();
                    long likeCount = likeRepository.countByResourceId(r.getId());
                    long bookmarkCount = bookmarkRepository.countByResourceId(r.getId());
                    ResourceResponse resp = ResourceResponse.from(r, likeCount, bookmarkCount);
                    resp.setBookmarkedByCurrentUser(true);
                    resp.setLikedByCurrentUser(likeRepository.existsByUserIdAndResourceId(user.getId(), r.getId()));
                    return resp;
                })
                .toList();
    }

    public boolean hasBookmarked(Long resourceId, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return bookmarkRepository.existsByUserIdAndResourceId(user.getId(), resourceId);
    }
}
