import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ShippingProgress from '../ShippingProgress.jsx';

describe('ShippingProgress', () => {
  it('renders all 4 steps for PAID with Paid as current', () => {
    render(<ShippingProgress status="PAID" />);
    expect(screen.getByRole('navigation', { name: /shipping progress/i })).toBeInTheDocument();
    expect(screen.getByText('Paid')).toBeInTheDocument();
    expect(screen.getByText('Processing')).toBeInTheDocument();
    expect(screen.getByText('Shipped')).toBeInTheDocument();
    expect(screen.getByText('Delivered')).toBeInTheDocument();
    const steps = screen.getAllByRole('listitem');
    expect(steps).toHaveLength(4);
    expect(steps[0]).toHaveAttribute('aria-current', 'step');
  });

  it('highlights Processing as current for PROCESSING status', () => {
    render(<ShippingProgress status="PROCESSING" />);
    const steps = screen.getAllByRole('listitem');
    expect(steps[1]).toHaveAttribute('aria-current', 'step');
    expect(steps[0]).not.toHaveAttribute('aria-current');
  });

  it('renders cancelled banner instead of tracker when CANCELLED', () => {
    render(
      <ShippingProgress
        status="CANCELLED"
        cancelledAt="2026-01-15T14:30:00"
      />,
    );
    expect(screen.queryByRole('navigation', { name: /shipping progress/i })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Order cancelled on/i);
  });
});
