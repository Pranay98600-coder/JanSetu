package com.jansetu.service;

import com.jansetu.dto.response.ComplaintAttachmentResponse;
import com.jansetu.entity.Complaint;
import com.jansetu.entity.ComplaintAttachment;
import com.jansetu.entity.User;
import com.jansetu.enums.Role;
import com.jansetu.repository.ComplaintAttachmentRepository;
import com.jansetu.repository.ComplaintRepository;
import com.jansetu.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import org.springframework.core.io.Resource;

import java.util.ArrayList;
import java.util.List;

@Service
public class ComplaintAttachmentService {

    private static final int MAX_IMAGES = 5;

    private final ComplaintAttachmentRepository attachmentRepository;
    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final EvidenceStorageService evidenceStorageService;

    public ComplaintAttachmentService(
            ComplaintAttachmentRepository attachmentRepository,
            ComplaintRepository complaintRepository,
            UserRepository userRepository,
            EvidenceStorageService evidenceStorageService
    ) {
        this.attachmentRepository = attachmentRepository;
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.evidenceStorageService = evidenceStorageService;
    }

    private User getCitizen(String email) {
        User citizen = userRepository.findByEmail(email.toLowerCase().trim())
                .orElseThrow(() ->
                        new RuntimeException("Citizen not found"));

        if (citizen.getRole() == null
                || !citizen.getRole().name().equals("CITIZEN")) {
            throw new RuntimeException("Citizen access required");
        }

        return citizen;
    }

    private Complaint getCitizenComplaint(
            Long complaintId,
            String email
    ) {
        User citizen = getCitizen(email);

        return complaintRepository
                .findByIdAndCitizenId(complaintId, citizen.getId())
                .orElseThrow(() ->
                        new RuntimeException(
                                "Complaint not found or access denied"
                        ));
    }

    private Complaint getOfficerComplaint(
            Long complaintId,
            String email
    ) {
        User officer = userRepository.findByEmail(email.toLowerCase().trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Officer not found"
                ));

        if (officer.getRole() != Role.OFFICER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Officer access required"
            );
        }

        return complaintRepository
                .findByIdAndAssignedOfficerId(complaintId, officer.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Assigned complaint not found"
                ));
    }

    @Transactional
    public List<ComplaintAttachmentResponse> saveAttachments(
            Complaint complaint,
            List<MultipartFile> images
    ) {
        if (images == null || images.isEmpty()) {
            return List.of();
        }

        if (images.size() > MAX_IMAGES) {
            throw new RuntimeException(
                    "Maximum 5 images are allowed per complaint"
            );
        }

        List<String> storedFiles = new ArrayList<>();
        List<ComplaintAttachment> attachments = new ArrayList<>();

        try {
            for (MultipartFile image : images) {

                if (image == null || image.isEmpty()) {
                    continue;
                }

                String storedFileName =
                        evidenceStorageService.store(image);

                storedFiles.add(storedFileName);

                ComplaintAttachment attachment =
                        new ComplaintAttachment();

                attachment.setComplaint(complaint);
                attachment.setOriginalFileName(
                        image.getOriginalFilename() != null
                                ? image.getOriginalFilename()
                                : "image"
                );
                attachment.setStoredFileName(storedFileName);
                attachment.setContentType(image.getContentType());

                attachments.add(attachment);
            }

            List<ComplaintAttachment> savedAttachments =
                    attachmentRepository.saveAll(attachments);

            return savedAttachments.stream()
                    .map(ComplaintAttachmentResponse::from)
                    .toList();

        } catch (Exception ex) {

            storedFiles.forEach(
                    evidenceStorageService::delete
            );

            throw new RuntimeException(
                    "Unable to save complaint images",
                    ex
            );
        }
    }

    @Transactional(readOnly = true)
    public List<ComplaintAttachmentResponse> getAttachments(
            Long complaintId,
            String email
    ) {
        getCitizenComplaint(complaintId, email);

        return attachmentRepository
                .findByComplaintIdOrderByUploadedAtDesc(complaintId)
                .stream()
                .map(ComplaintAttachmentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Resource getAttachmentImage(
            Long complaintId,
            Long attachmentId,
            String email
    ) {
        getCitizenComplaint(complaintId, email);

        ComplaintAttachment attachment =
                attachmentRepository
                        .findByIdAndComplaintId(
                                attachmentId,
                                complaintId
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Attachment not found"
                                ));

        return evidenceStorageService.load(
                attachment.getStoredFileName()
        );
    }

    @Transactional(readOnly = true)
    public List<ComplaintAttachmentResponse> getOfficerAttachments(
            Long complaintId,
            String email
    ) {
        Complaint complaint = getOfficerComplaint(complaintId, email);

        return attachmentRepository
                .findByComplaintIdOrderByUploadedAtDesc(complaint.getId())
                .stream()
                .map(ComplaintAttachmentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Resource getOfficerAttachmentImage(
            Long complaintId,
            Long attachmentId,
            String email
    ) {
        getOfficerComplaint(complaintId, email);

        ComplaintAttachment attachment = attachmentRepository
                .findByIdAndComplaintId(attachmentId, complaintId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Complaint attachment not found"
                ));

        return evidenceStorageService.load(attachment.getStoredFileName());
    }
}