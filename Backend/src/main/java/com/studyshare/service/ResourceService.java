package com.studyshare.service;

import com.studyshare.dto.*;
import com.studyshare.exception.*;
import com.studyshare.model.Resource;
import com.studyshare.model.User;
import com.studyshare.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class ResourceService {

    private static final Logger log = LoggerFactory.getLogger(ResourceService.class);

    private final ResourceRepository resourceRepository;
    private final UserRepository userRepository;
    private final LikeRepository likeRepository;
    private final BookmarkRepository bookmarkRepository;
    private final FileStorageService fileStorageService;

    public ResourceService(ResourceRepository resourceRepository,
                           UserRepository userRepository,
                           LikeRepository likeRepository,
                           BookmarkRepository bookmarkRepository,
                           FileStorageService fileStorageService) {
        this.resourceRepository = resourceRepository;
        this.userRepository = userRepository;
        this.likeRepository = likeRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.fileStorageService = fileStorageService;
    }

    public Page<ResourceResponse> listResources(String q, String subject, String typeStr,
                                                 Integer year, Long uploaderId,
                                                 String sort, int page, int size,
                                                 Long currentUserId) {
        Sort sorting = switch (sort != null ? sort.toLowerCase() : "newest") {
            case "popular" -> Sort.by(Sort.Direction.DESC, "downloadCount");
            case "oldest"  -> Sort.by(Sort.Direction.ASC, "createdAt");
            default        -> Sort.by(Sort.Direction.DESC, "createdAt");
        };

        Resource.ResourceType type = null;
        if (typeStr != null && !typeStr.isBlank()) {
            try { type = Resource.ResourceType.valueOf(typeStr.toUpperCase()); }
            catch (IllegalArgumentException ignored) {}
        }

        Pageable pageable = PageRequest.of(page, size, sorting);
        Page<Resource> resources = resourceRepository.searchResources(
                q != null && q.isBlank() ? null : q,
                subject != null && subject.isBlank() ? null : subject,
                type, year, uploaderId, pageable);

        return resources.map(r -> enrichResponse(r, currentUserId));
    }

    public ResourceResponse getById(Long id, Long currentUserId) {
        Resource resource = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found."));

        // Increment view count
        resource.setViewCount(resource.getViewCount() + 1);
        resourceRepository.save(resource);

        return enrichResponse(resource, currentUserId);
    }

    @Transactional
    public ResourceResponse upload(String title, String description, String typeStr,
                                    String subject, Integer year, String tags, String url,
                                    MultipartFile file, String email) {
        User uploader = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Resource.ResourceType type;
        try {
            type = Resource.ResourceType.valueOf(typeStr.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid resource type: " + typeStr);
        }

        Resource resource = Resource.builder()
                .title(title)
                .description(description)
                .type(type)
                .subject(subject)
                .year(year)
                .tags(tags)
                .url(url)
                .uploader(uploader)
                .downloadCount(0L)
                .viewCount(0L)
                .build();

        if (file != null && !file.isEmpty()) {
            String storedName = fileStorageService.store(file);
            resource.setFileUrl("/uploads/" + storedName);
            resource.setFileName(file.getOriginalFilename());
            resource.setFileSize(file.getSize());
        }

        resource = resourceRepository.save(resource);
        log.info("Resource uploaded: id={} title={} by={}", resource.getId(), title, email);

        return enrichResponse(resource, uploader.getId());
    }

    @Transactional
    public void delete(Long id, String email) {
        Resource resource = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found."));

        if (!resource.getUploader().getEmail().equals(email)) {
            throw new ForbiddenException("You can only delete your own resources.");
        }

        // Delete stored file
        if (resource.getFileUrl() != null) {
            String fileName = resource.getFileUrl().replace("/uploads/", "");
            fileStorageService.delete(fileName);
        }

        resourceRepository.delete(resource);
        log.info("Resource deleted: id={} by={}", id, email);
    }

    public List<ResourceResponse> getTrending(int limit) {
        Pageable pageable = PageRequest.of(0, limit);
        return resourceRepository.findTrending(pageable).stream()
                .map(r -> enrichResponse(r, null))
                .toList();
    }

    @Transactional
    public void incrementDownload(Long id) {
        Resource resource = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found."));
        resource.setDownloadCount(resource.getDownloadCount() + 1);
        resourceRepository.save(resource);
    }

    private ResourceResponse enrichResponse(Resource r, Long currentUserId) {
        long likeCount = likeRepository.countByResourceId(r.getId());
        long bookmarkCount = bookmarkRepository.countByResourceId(r.getId());

        ResourceResponse resp = ResourceResponse.from(r, likeCount, bookmarkCount);

        if (currentUserId != null) {
            resp.setLikedByCurrentUser(likeRepository.existsByUserIdAndResourceId(currentUserId, r.getId()));
            resp.setBookmarkedByCurrentUser(bookmarkRepository.existsByUserIdAndResourceId(currentUserId, r.getId()));
        }

        return resp;
    }
}
