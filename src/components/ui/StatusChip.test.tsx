import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusChip } from './StatusChip';

describe('StatusChip', () => {
  it('shows the request status label accessibly', () => {
    render(<StatusChip status="confirmed" />);
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });
});
