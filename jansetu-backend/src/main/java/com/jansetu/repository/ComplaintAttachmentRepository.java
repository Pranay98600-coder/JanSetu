package com.jansetu.repository;

import com.jansetu.entity.ComplaintAttachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ComplaintAttachmentRepository
        extends JpaRepository<ComplaintAttachment, Long> {

    List<ComplaintAttachment> findByComplaintIdOrderByUploadedAtDesc(Long complaintId);

    Optional<ComplaintAttachment> findByIdAndComplaintId(
            Long attachmentId,
            Long complaintId
    );
}