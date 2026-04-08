package com.studyshare.service;

import com.studyshare.dto.*;
import com.studyshare.model.User;
import com.studyshare.exception.ResourceNotFoundException;
import com.studyshare.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class DashboardService {

    private final ResourceRepository resourceRepository;
    private final LikeRepository likeRepository;
    private final BookmarkRepository bookmarkRepository;
    private final UserRepository userRepository;

    public DashboardService(ResourceRepository resourceRepository,
                            LikeRepository likeRepository,
                            BookmarkRepository bookmarkRepository,
                            UserRepository userRepository) {
        this.resourceRepository = resourceRepository;
        this.likeRepository = likeRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.userRepository = userRepository;
    }

    public DashboardStatsResponse getStats(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        long uploads = resourceRepository.countByUploaderId(user.getId());
        long downloads = resourceRepository.sumDownloadsByUploaderId(user.getId());
        long likes = likeRepository.countByResourceUploaderId(user.getId());
        long bookmarks = bookmarkRepository.countByUserId(user.getId());

        return DashboardStatsResponse.builder()
                .uploads(uploads)
                .downloads(downloads)
                .likes(likes)
                .bookmarks(bookmarks)
                .build();
    }

    public List<ResourceResponse> getTrending() {
        return resourceRepository.findTrending(PageRequest.of(0, 5)).stream()
                .map(r -> {
                    long likeCount = likeRepository.countByResourceId(r.getId());
                    long bookmarkCount = bookmarkRepository.countByResourceId(r.getId());
                    return ResourceResponse.from(r, likeCount, bookmarkCount);
                })
                .toList();
    }

    public ChartDataResponse getChartData(String period) {
        List<String> labels = new ArrayList<>();
        List<Long> uploads = new ArrayList<>();
        List<Long> downloads = new ArrayList<>();

        LocalDate today = LocalDate.now();

        int days = switch (period != null ? period.toLowerCase() : "week") {
            case "month" -> 30;
            case "year"  -> 12;
            default      -> 7;
        };

        if ("year".equals(period)) {
            for (int i = days - 1; i >= 0; i--) {
                LocalDate month = today.minusMonths(i).withDayOfMonth(1);
                LocalDateTime start = month.atStartOfDay();
                LocalDateTime end = month.plusMonths(1).atStartOfDay();

                labels.add(month.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH));
                uploads.add(resourceRepository.countCreatedBetween(start, end));
                downloads.add(0L); // Download breakdown by period not tracked per-record
            }
        } else {
            for (int i = days - 1; i >= 0; i--) {
                LocalDate date = today.minusDays(i);
                LocalDateTime start = date.atStartOfDay();
                LocalDateTime end = date.atTime(LocalTime.MAX);

                DayOfWeek dow = date.getDayOfWeek();
                labels.add(dow.getDisplayName(TextStyle.SHORT, Locale.ENGLISH));
                uploads.add(resourceRepository.countCreatedBetween(start, end));
                downloads.add(0L);
            }
        }

        return ChartDataResponse.builder()
                .labels(labels)
                .uploads(uploads)
                .downloads(downloads)
                .build();
    }
}
