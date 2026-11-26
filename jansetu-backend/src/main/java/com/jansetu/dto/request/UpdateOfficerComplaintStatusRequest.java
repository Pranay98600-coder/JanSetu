package com.jansetu.dto.request;

import com.jansetu.enums.ComplaintStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateOfficerComplaintStatusRequest(

    @NotNull(message = "Complaint status is required")
    ComplaintStatus status,

    @Size(max = 500, message = "Investigation remarks must not exceed 500 characters")
    String remarks

) {}