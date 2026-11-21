package com.jansetu.dto.response;

import com.jansetu.entity.ComplaintAttachment;

import java.time.LocalDateTime;

public record ComplaintAttachmentResponse(
        Long id,
        Long complaintId,
        String originalFileName,
        String contentType,
        LocalDateTime uploadedAt
) {
    public static ComplaintAttachmentResponse from(
            ComplaintAttachment attachment
    ) {
        return new ComplaintAttachmentResponse(
                attachment.getId(),
                attachment.getComplaint().getId(),
                attachment.getOriginalFileName(),
                attachment.getContentType(),
                attachment.getUploadedAt()
        );
    }
}