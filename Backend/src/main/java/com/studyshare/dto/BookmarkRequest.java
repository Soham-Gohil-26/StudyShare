package com.studyshare.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class BookmarkRequest {

    @NotNull(message = "Resource ID is required")
    private Long resourceId;
}
