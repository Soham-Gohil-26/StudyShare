package com.studyshare.dto;

import com.studyshare.model.Comment;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class CommentResponse {
    private Long id;
    private String text;
    private UserResponse uploader;
    private LocalDateTime createdAt;

    public static CommentResponse from(Comment c) {
        return CommentResponse.builder()
                .id(c.getId())
                .text(c.getText())
                .uploader(UserResponse.from(c.getUser()))
                .createdAt(c.getCreatedAt())
                .build();
    }
}
