package com.studyshare.repository;

import com.studyshare.model.Like;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface LikeRepository extends JpaRepository<Like, Long> {
    Optional<Like> findByUserIdAndResourceId(Long userId, Long resourceId);
    boolean existsByUserIdAndResourceId(Long userId, Long resourceId);
    long countByResourceId(Long resourceId);
    long countByResourceUploaderId(Long uploaderId);
}
