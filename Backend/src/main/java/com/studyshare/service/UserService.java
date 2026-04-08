package com.studyshare.service;

import com.studyshare.dto.*;
import com.studyshare.exception.*;
import com.studyshare.model.User;
import com.studyshare.repository.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final ResourceRepository resourceRepository;
    private final LikeRepository likeRepository;
    private final BookmarkRepository bookmarkRepository;
    private final PasswordEncoder passwordEncoder;
    private final FileStorageService fileStorageService;

    public UserService(UserRepository userRepository, ResourceRepository resourceRepository,
                       LikeRepository likeRepository, BookmarkRepository bookmarkRepository,
                       PasswordEncoder passwordEncoder, FileStorageService fileStorageService) {
        this.userRepository = userRepository;
        this.resourceRepository = resourceRepository;
        this.likeRepository = likeRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.passwordEncoder = passwordEncoder;
        this.fileStorageService = fileStorageService;
    }

    public UserResponse getById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return enrichUserResponse(user);
    }

    @Transactional
    public UserResponse update(Long id, UserUpdateRequest req, String email) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        if (!user.getEmail().equals(email)) {
            throw new ForbiddenException("You can only update your own profile.");
        }

        user.setName(req.getName());
        if (req.getCollege() != null) user.setCollege(req.getCollege());
        if (req.getYear() != null) user.setYear(req.getYear());
        if (req.getBio() != null) user.setBio(req.getBio());

        user = userRepository.save(user);
        return enrichUserResponse(user);
    }

    @Transactional
    public void changePassword(Long id, ChangePasswordRequest req, String email) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        if (!user.getEmail().equals(email)) {
            throw new ForbiddenException("You can only change your own password.");
        }

        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect.");
        }

        user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional
    public String uploadAvatar(Long id, MultipartFile file, String email) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        if (!user.getEmail().equals(email)) {
            throw new ForbiddenException("You can only update your own avatar.");
        }

        String storedName = fileStorageService.store(file);
        String avatarUrl = "/uploads/" + storedName;
        user.setAvatarUrl(avatarUrl);
        userRepository.save(user);

        return avatarUrl;
    }

    @Transactional
    public void delete(Long id, String email) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        if (!user.getEmail().equals(email)) {
            throw new ForbiddenException("You can only delete your own account.");
        }

        userRepository.delete(user);
    }

    public UserResponse getStats(Long id) {
        return getById(id);
    }

    private UserResponse enrichUserResponse(User user) {
        long uploadCount = resourceRepository.countByUploaderId(user.getId());
        long downloadCount = resourceRepository.sumDownloadsByUploaderId(user.getId());
        long likeCount = likeRepository.countByResourceUploaderId(user.getId());

        UserResponse resp = UserResponse.from(user);
        resp.setUploadCount(uploadCount);
        resp.setDownloadCount(downloadCount);
        resp.setLikeCount(likeCount);
        return resp;
    }
}
