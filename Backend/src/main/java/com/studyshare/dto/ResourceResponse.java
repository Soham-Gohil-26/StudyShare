package com.studyshare.dto;

import com.studyshare.model.Resource;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class ResourceResponse {
    private Long id;
    private String title;
    private String description;
    private String type;
    private String subject;
    private Integer year;
    private String tags;
    private String fileUrl;
    private String fileName;
    private Long fileSize;
    private String url;
    private Long downloadCount;
    private Long viewCount;
    private Long likeCount;
    private Long bookmarkCount;
    private UserResponse uploader;
    private LocalDateTime createdAt;

    // Populated per-request for logged-in users
    private Boolean likedByCurrentUser;
    private Boolean bookmarkedByCurrentUser;

    public static ResourceResponse from(Resource r, long likeCount, long bookmarkCount) {
        return ResourceResponse.builder()
                .id(r.getId())
                .title(r.getTitle())
                .description(r.getDescription())
                .type(r.getType().name())
                .subject(r.getSubject())
                .year(r.getYear())
                .tags(r.getTags())
                .fileUrl(r.getFileUrl())
                .fileName(r.getFileName())
                .fileSize(r.getFileSize())
                .url(r.getUrl())
                .downloadCount(r.getDownloadCount())
                .viewCount(r.getViewCount())
                .likeCount(likeCount)
                .bookmarkCount(bookmarkCount)
                .uploader(UserResponse.from(r.getUploader()))
                .createdAt(r.getCreatedAt())
                .build();
    }
}
