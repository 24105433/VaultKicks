package com.vaultkicks.orders.service;

/**
 * Result of a mock payment capture after the cancel window closes.
 */
public record CaptureResult(boolean captured, String captureId) {}
