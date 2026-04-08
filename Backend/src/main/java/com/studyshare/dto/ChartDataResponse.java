package com.studyshare.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class ChartDataResponse {
    private List<String> labels;
    private List<Long> uploads;
    private List<Long> downloads;
}
