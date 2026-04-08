package com.studyshare.repository;

import com.studyshare.model.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ResourceRepository extends JpaRepository<Resource, Long> {

    Page<Resource> findByUploaderId(Long uploaderId, Pageable pageable);

    @Query("SELECT r FROM Resource r WHERE " +
           "(:q IS NULL OR LOWER(r.title) LIKE LOWER(CONCAT('%', :q, '%'))) AND " +
           "(:subject IS NULL OR LOWER(r.subject) = LOWER(:subject)) AND " +
           "(:type IS NULL OR r.type = :type) AND " +
           "(:year IS NULL OR r.year = :year) AND " +
           "(:uploaderId IS NULL OR r.uploader.id = :uploaderId)")
    Page<Resource> searchResources(
            @Param("q") String q,
            @Param("subject") String subject,
            @Param("type") Resource.ResourceType type,
            @Param("year") Integer year,
            @Param("uploaderId") Long uploaderId,
            Pageable pageable);

    @Query("SELECT r FROM Resource r ORDER BY r.downloadCount DESC")
    List<Resource> findTrending(Pageable pageable);

    long countByUploaderId(Long uploaderId);

    @Query("SELECT COALESCE(SUM(r.downloadCount), 0) FROM Resource r WHERE r.uploader.id = :userId")
    long sumDownloadsByUploaderId(@Param("userId") Long userId);

    @Query("SELECT COUNT(r) FROM Resource r WHERE r.createdAt >= :since")
    long countCreatedSince(@Param("since") LocalDateTime since);

    @Query("SELECT COALESCE(SUM(r.downloadCount), 0) FROM Resource r WHERE r.createdAt >= :since")
    long sumDownloadsSince(@Param("since") LocalDateTime since);

    @Query("SELECT COUNT(r) FROM Resource r WHERE r.createdAt BETWEEN :start AND :end")
    long countCreatedBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
