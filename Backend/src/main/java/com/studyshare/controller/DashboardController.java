package com.studyshare.controller;

import com.studyshare.dto.*;
import com.studyshare.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/stats")
    public ResponseEntity<DashboardStatsResponse> stats(@AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(dashboardService.getStats(userDetails.getUsername()));
    }

    @GetMapping("/trending")
    public ResponseEntity<List<ResourceResponse>> trending() {
        return ResponseEntity.ok(dashboardService.getTrending());
    }

    @GetMapping("/chart-data")
    public ResponseEntity<ChartDataResponse> chartData(
            @RequestParam(defaultValue = "week") String period,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(dashboardService.getChartData(period));
    }
}
