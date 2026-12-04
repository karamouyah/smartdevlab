package com.smartdevlab.integration;

import com.smartdevlab.domain.LabResource;
import com.smartdevlab.domain.SoftwareImage;

public interface OrchestratorAdapter {

    record DeploymentResult(
            String containerId,
            String sshHost,
            String sshUsername,
            String sshPassword,
            String webUrl
    ) {}

    DeploymentResult deployContainer(LabResource node, SoftwareImage image, String studentEmail);

    void stopContainer(String containerId);
}
