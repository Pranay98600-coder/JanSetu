package com.jansetu.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.jansetu.entity.User;
import com.jansetu.enums.Role;
import com.jansetu.repository.ComplaintAttachmentRepository;
import com.jansetu.repository.ComplaintRepository;
import com.jansetu.repository.UserRepository;

class ComplaintAttachmentServiceTest {

    @Test
    void doesNotAllowCitizenToUseOfficerAttachmentAccess() {
        ComplaintAttachmentRepository attachmentRepository =
                mock(ComplaintAttachmentRepository.class);
        ComplaintRepository complaintRepository =
                mock(ComplaintRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        EvidenceStorageService evidenceStorageService =
                mock(EvidenceStorageService.class);
        ComplaintAttachmentService service = new ComplaintAttachmentService(
                attachmentRepository,
                complaintRepository,
                userRepository,
                evidenceStorageService
        );

        User citizen = new User();
        citizen.setRole(Role.CITIZEN);
        when(userRepository.findByEmail("citizen@example.org"))
                .thenReturn(Optional.of(citizen));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.getOfficerAttachments(
                        42L,
                        "citizen@example.org"
                )
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verifyNoInteractions(complaintRepository, attachmentRepository);
    }
}
