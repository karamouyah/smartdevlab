package com.smartdevlab.integration;

import com.smartdevlab.domain.LabResource;
import com.smartdevlab.domain.SoftwareImage;
import java.security.SecureRandom;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Simulated laboratory container orchestrator for local/dev execution.
 */
@Service
public class MockOrchestratorAdapter implements OrchestratorAdapter {

    private static final Logger log = LoggerFactory.getLogger(MockOrchestratorAdapter.class);
    private static final String CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    private final SecureRandom random = new SecureRandom();

    @Override
    public DeploymentResult deployContainer(LabResource node, SoftwareImage image, String studentEmail) {
        String shortId = UUID.randomUUID().toString().substring(0, 8);
        String containerId = "sdl-" + node.getHardwareType().toLowerCase().replaceAll("[^a-z0-9]+", "-") + "-" + shortId;
        String username = "stu_" + shortId.substring(0, 5);
        String password = randomToken(12);
        String host = node.getName().toLowerCase().replaceAll("[^a-z0-9]+", "-") + ".lab.smartdevlab.edu";
        String webUrl = "https://ide.smartdevlab.edu/sessions/" + shortId;

        log.info("[Orchestrator] Deployed container {} (image={}) on node {} for {}",
                containerId, image != null ? image.getDockerRef() : "default", node.getName(), studentEmail);
        return new DeploymentResult(containerId, host, username, password, webUrl);
    }

    @Override
    public void stopContainer(String containerId) {
        log.info("[Orchestrator] Cleanly stopped and removed container {}", containerId);
    }

    private String randomToken(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(CHARS.charAt(random.nextInt(CHARS.length())));
        }
        return sb.toString();
    }
}
