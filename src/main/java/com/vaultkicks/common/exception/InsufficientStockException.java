package com.vaultkicks.common.exception;

import java.util.List;
import java.util.UUID;

/**
 * Thrown when one or more cart items cannot be fully reserved at checkout time.
 * Carries structured details of which items had problems, for the response payload.
 */
public class InsufficientStockException extends RuntimeException {

    private final List<StockProblem> problems;

    public InsufficientStockException(List<StockProblem> problems) {
        super("Insufficient stock for one or more items");
        this.problems = List.copyOf(problems);
    }

    public List<StockProblem> getProblems() {
        return problems;
    }

    public record StockProblem(
            UUID sizeVariantId,
            int requested,
            int available
    ) {}
}
