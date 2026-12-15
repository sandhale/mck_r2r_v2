import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IdentityFallbackForm } from '../components/apply/IdentityFallbackForm';

function photo() {
  return new File(['not-read'], 'passport.jpg', { type: 'image/jpeg' });
}

describe('IdentityFallbackForm', () => {
  it('shows the warning, the document choices and the photo guidance', () => {
    render(<IdentityFallbackForm onSubmit={vi.fn()} />);
    expect(screen.getByText('We could not confirm your identity digitally')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Passport' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Driving licence' })).not.toBeChecked();
    expect(screen.getByLabelText('Expiry date (required)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add photo' })).toBeInTheDocument();
    expect(screen.getByText('JPG or PNG. Make sure all four corners and the expiry date are visible.')).toBeInTheDocument();
  });

  it('asks for the expiry date and the photo', async () => {
    const onSubmit = vi.fn();
    render(<IdentityFallbackForm onSubmit={onSubmit} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Submit document' }));
    expect(await screen.findByText('Enter the expiry date.')).toBeInTheDocument();
    expect(screen.getByText('Add a photo of your document.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects a malformed and a past expiry date', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<IdentityFallbackForm onSubmit={onSubmit} />);
    await user.upload(screen.getByLabelText('Photo of your document'), photo());
    await user.type(screen.getByLabelText('Expiry date (required)'), '31/02/2031');
    await user.click(screen.getByRole('button', { name: 'Submit document' }));
    expect(await screen.findByText(/Enter the date as dd\/mm\/yyyy/)).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Expiry date (required)'));
    await user.type(screen.getByLabelText('Expiry date (required)'), '01/01/2020');
    await user.click(screen.getByRole('button', { name: 'Submit document' }));
    expect(await screen.findByText(/This document has expired/)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the type, an ISO expiry and a generated doc- reference, never file content', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<IdentityFallbackForm onSubmit={onSubmit} />);
    await user.click(screen.getByRole('radio', { name: 'Driving licence' }));
    await user.type(screen.getByLabelText('Expiry date (required)'), '22/07/2031');
    await user.upload(screen.getByLabelText('Photo of your document'), photo());
    expect(screen.getByText('Photo added: passport.jpg')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Submit document' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const sent = onSubmit.mock.calls[0]?.[0] as { documentType: string; expiryDate: string; reference: string };
    expect(sent.documentType).toBe('DRIVING_LICENCE');
    expect(sent.expiryDate).toBe('2031-07-22');
    expect(sent.reference).toMatch(/^doc-/);
    expect(sent.reference).not.toContain('passport');
  });
});
