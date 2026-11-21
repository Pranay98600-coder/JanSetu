package com.jansetu.service;

import com.jansetu.dto.request.CreateComplaintRequest;
import com.jansetu.dto.response.ComplaintResponse;
import com.jansetu.entity.Complaint;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class CitizenComplaintSubmissionService {

    private final ComplaintService complaintService;
    private final ComplaintAttachmentService attachmentService;

    public CitizenComplaintSubmissionService(
            ComplaintService complaintService,
            ComplaintAttachmentService attachmentService
    ) {
        this.complaintService = complaintService;
        this.attachmentService = attachmentService;
    }

    @Transactional
    public ComplaintResponse submitComplaint(
            CreateComplaintRequest request,
            List<MultipartFile> images,
            String email
    ) {
        Complaint complaint =
                complaintService.createComplaintEntity(
                        request,
                        email
                );

        attachmentService.saveAttachments(
                complaint,
                images
        );

        return ComplaintResponse.from(complaint);
    }
}