package com.studyshare.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UserUpdateRequest {

    @NotBlank(message = "Name is required")
    private String name;

    private String email;
    private String college;
    private Integer year;
    private String bio;
}
