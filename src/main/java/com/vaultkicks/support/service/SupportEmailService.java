package com.vaultkicks.support.service;

import com.vaultkicks.support.dto.ProblemReportCategory;
import com.vaultkicks.support.dto.ProblemReportRequest;
import com.vaultkicks.support.exception.EmailSendFailedException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
@RequiredArgsConstructor
@Slf4j
public class SupportEmailService {

    private final JavaMailSender javaMailSender;

    @Value("${vaultkicks.mail.from:noreply@vaultkicks.local}")
    private String mailFrom;

    @Value("${support.email.to:vaultkicks.support@gmail.com}")
    private String supportEmailTo;

    public void sendProblemReport(String userName, String userEmail, ProblemReportRequest request) {
        ProblemReportCategory category = request.category();
        String subject = "[VaultKicks Support] [" + category + "] " + request.subject();
        String body =
                "Submitted by: "
                        + userName
                        + " <"
                        + userEmail
                        + ">\n"
                        + "Category: "
                        + category
                        + "\n"
                        + "Subject: "
                        + request.subject()
                        + "\n"
                        + "Timestamp: "
                        + Instant.now()
                        + "\n\n"
                        + request.description();

        log.info(
                "Sending problem report email to {} [from={}, category={}]",
                supportEmailTo,
                userEmail,
                category);

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailFrom);
            message.setTo(supportEmailTo);
            message.setSubject(subject);
            message.setText(body);
            javaMailSender.send(message);
            log.info("Problem report email sent to {}", supportEmailTo);
        } catch (Exception e) {
            log.error("Problem report email send failed [to={}]", supportEmailTo, e);
            throw new EmailSendFailedException("Could not send your report. Please try again.", e);
        }
    }
}
