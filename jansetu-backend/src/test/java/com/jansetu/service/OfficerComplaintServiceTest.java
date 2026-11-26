package com.jansetu.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.jansetu.dto.request.UpdateOfficerComplaintStatusRequest;
import com.jansetu.entity.Complaint;
import com.jansetu.entity.User;
import com.jansetu.enums.ComplaintPriority;
import com.jansetu.enums.ComplaintStatus;
import com.jansetu.enums.Role;
import com.jansetu.repository.ComplaintRepository;
import com.jansetu.repository.ResolutionEvidenceRepository;
import com.jansetu.repository.UserRepository;

class OfficerComplaintServiceTest {

    private static final String OFFICER_EMAIL = "officer@example.org";
    private static final Long COMPLAINT_ID = 42L;
    private static final Long OFFICER_ID = 7L;

    @Test
    void loadsOnlyComplaintAssignedToAuthenticatedOfficer() {
        TestContext context = new TestContext();
        Complaint complaint = context.complaint(ComplaintStatus.ASSIGNED);
        context.stubAssignedComplaint(complaint);

        var response = context.service.getMyAssignedComplaint(
                COMPLAINT_ID,
                OFFICER_EMAIL
        );

        assertEquals(complaint.getTitle(), response.title());
        verify(context.complaintRepository).findByIdAndAssignedOfficerId(
                COMPLAINT_ID,
                OFFICER_ID
        );
    }

    @Test
    void recordsRemarksWhenStartingAssignedComplaint() {
        TestContext context = new TestContext();
        Complaint complaint = context.complaint(ComplaintStatus.ASSIGNED);
        context.stubAssignedComplaint(complaint);

        context.service.updateComplaintStatus(
                COMPLAINT_ID,
                OFFICER_EMAIL,
                new UpdateOfficerComplaintStatusRequest(
                        ComplaintStatus.IN_PROGRESS,
                        "Visited the site and started repairs."
                )
        );

        verify(context.historyService).recordStatusChange(
                complaint,
                ComplaintStatus.ASSIGNED,
                ComplaintStatus.IN_PROGRESS,
                context.officer,
                "Visited the site and started repairs."
        );
    }

    @Test
    void recordsRemarksAsAnInProgressUpdateWithoutChangingStatus() {
        TestContext context = new TestContext();
        Complaint complaint = context.complaint(ComplaintStatus.IN_PROGRESS);
        context.stubAssignedComplaint(complaint);

        context.service.updateComplaintStatus(
                COMPLAINT_ID,
                OFFICER_EMAIL,
                new UpdateOfficerComplaintStatusRequest(
                        ComplaintStatus.IN_PROGRESS,
                        "Work is continuing at the site."
                )
        );

        verify(context.historyService).recordStatusChange(
                complaint,
                ComplaintStatus.IN_PROGRESS,
                ComplaintStatus.IN_PROGRESS,
                context.officer,
                "Work is continuing at the site."
        );
    }

    @Test
    void doesNotAllowResolvedComplaintToReturnToProgress() {
        TestContext context = new TestContext();
        Complaint complaint = context.complaint(ComplaintStatus.RESOLVED);
        context.stubAssignedComplaint(complaint);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> context.service.updateComplaintStatus(
                        COMPLAINT_ID,
                        OFFICER_EMAIL,
                        new UpdateOfficerComplaintStatusRequest(
                                ComplaintStatus.IN_PROGRESS,
                                "Attempted reopen."
                        )
                )
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(context.complaintRepository, never()).save(any(Complaint.class));
        verify(context.historyService, never()).recordStatusChange(
                any(Complaint.class),
                any(ComplaintStatus.class),
                any(ComplaintStatus.class),
                any(User.class),
                any(String.class)
        );
    }

    @Test
    void doesNotAllowResolutionEvidenceToBeSubmittedTwice() {
        TestContext context = new TestContext();
        Complaint complaint = context.complaint(ComplaintStatus.RESOLVED);
        context.stubAssignedComplaint(complaint);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> context.service.submitResolutionEvidence(
                        COMPLAINT_ID,
                        OFFICER_EMAIL,
                        "Resolution already submitted.",
                        List.of()
                )
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(context.evidenceRepository, never()).saveAll(any());
    }

    private static class TestContext {
        private final ComplaintRepository complaintRepository =
                mock(ComplaintRepository.class);
        private final UserRepository userRepository =
                mock(UserRepository.class);
        private final ResolutionEvidenceRepository evidenceRepository =
                mock(ResolutionEvidenceRepository.class);
        private final EvidenceStorageService evidenceStorageService =
                mock(EvidenceStorageService.class);
        private final ComplaintHistoryService historyService =
                mock(ComplaintHistoryService.class);
        private final User officer = new User();
        private final OfficerComplaintService service;

        private TestContext() {
            officer.setId(OFFICER_ID);
            officer.setRole(Role.OFFICER);
            when(userRepository.findByEmail(OFFICER_EMAIL))
                    .thenReturn(Optional.of(officer));

            service = new OfficerComplaintService(
                    complaintRepository,
                    userRepository,
                    evidenceRepository,
                    evidenceStorageService,
                    historyService
            );
        }

        private Complaint complaint(ComplaintStatus status) {
            User citizen = new User();
            citizen.setId(2L);

            Complaint complaint = new Complaint();
            complaint.setComplaintNumber("JS-42");
            complaint.setTitle("Streetlight outage");
            complaint.setCategory("Street Lighting");
            complaint.setStatus(status);
            complaint.setPriority(ComplaintPriority.HIGH);
            complaint.setCitizen(citizen);
            return complaint;
        }

        private void stubAssignedComplaint(Complaint complaint) {
            when(complaintRepository.findByIdAndAssignedOfficerId(
                    COMPLAINT_ID,
                    OFFICER_ID
            )).thenReturn(Optional.of(complaint));
            when(complaintRepository.save(any(Complaint.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));
        }
    }
}
