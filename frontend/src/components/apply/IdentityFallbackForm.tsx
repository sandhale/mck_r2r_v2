import { type FormEvent, useRef, useState } from 'react';
import { ArrowRight, Upload } from '@carbon/icons-react';
import { Button, FormGroup, InlineLoading, InlineNotification, RadioButton, RadioButtonGroup, TextInput } from '@carbon/react';
import { todayIso, ukDateToIso } from '../../lib/date-format';
import { buildDocumentReference } from '../../lib/identity-sandbox';

export type FallbackDocumentType = 'PASSPORT' | 'DRIVING_LICENCE';

export interface FallbackSubmission {
  documentType: FallbackDocumentType;
  /** ISO yyyy-MM-dd. */
  expiryDate: string;
  /** Generated protected reference (`doc-<uuid>`); the photo itself is never read or sent. */
  reference: string;
}

interface Props {
  busy?: boolean;
  onSubmit: (submission: FallbackSubmission) => void;
}

/** WF3 state C: warning plus the backup document form (passport or driving licence). */
export function IdentityFallbackForm({ busy = false, onSubmit }: Props) {
  const [documentType, setDocumentType] = useState<FallbackDocumentType>('PASSPORT');
  const [expiry, setExpiry] = useState('');
  const [reference, setReference] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ expiry?: string; photo?: string }>({});
  const fileInput = useRef<HTMLInputElement>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: { expiry?: string; photo?: string } = {};
    const iso = ukDateToIso(expiry);
    if (!expiry.trim()) found.expiry = 'Enter the expiry date.';
    else if (!iso) found.expiry = 'Enter the date as dd/mm/yyyy. For example, 22/07/2031';
    else if (iso <= todayIso()) found.expiry = 'This document has expired. Use a document that has not expired.';
    if (!reference) found.photo = 'Add a photo of your document.';
    setErrors(found);
    if (found.expiry || found.photo || !iso || !reference) return;
    onSubmit({ documentType, expiryDate: iso, reference });
  }

  return (
    <section className="r2r-tile r2r-stack" aria-labelledby="fallback-title">
      <h2 id="fallback-title" className="r2r-heading-02">
        Use a passport or driving licence instead
      </h2>
      <InlineNotification
        role="alert"
        kind="warning"
        lowContrast
        hideCloseButton
        title="We could not confirm your identity digitally"
        subtitle="You can still continue. Add a passport or driving licence below. Your application stays on hold until we have it."
      />
      <form noValidate onSubmit={submit} aria-labelledby="fallback-title">
        <div className="r2r-form-grid">
          <RadioButtonGroup
            legendText="Document type (required)"
            name="documentType"
            orientation="vertical"
            valueSelected={documentType}
            onChange={(value) => setDocumentType(value as FallbackDocumentType)}
          >
            <RadioButton id="doc-passport" labelText="Passport" value="PASSPORT" />
            <RadioButton id="doc-licence" labelText="Driving licence" value="DRIVING_LICENCE" />
          </RadioButtonGroup>
          <TextInput
            id="doc-expiry"
            labelText="Expiry date (required)"
            helperText="Format dd/mm/yyyy. The date printed on your document. For example, 22/07/2031"
            inputMode="numeric"
            value={expiry}
            invalid={Boolean(errors.expiry)}
            invalidText={errors.expiry}
            onChange={(e) => setExpiry(e.target.value)}
          />
        </div>
        <FormGroup legendText="Photo of your document (required)">
          <div className="r2r-file-row">
            <Button kind="tertiary" type="button" renderIcon={Upload} onClick={() => fileInput.current?.click()}>
              Add photo
            </Button>
            <span className="r2r-muted">JPG or PNG. Make sure all four corners and the expiry date are visible.</span>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png"
            aria-label="Photo of your document"
            className="r2r-file-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              // Only the name is kept for display; the file is never read, stored or sent.
              setFileName(file ? file.name : null);
              setReference(file ? buildDocumentReference() : null);
            }}
          />
          {fileName && <p className="r2r-muted">{`Photo added: ${fileName}`}</p>}
          {errors.photo && <p className="r2r-field-error">{errors.photo}</p>}
        </FormGroup>
        <div className="r2r-btn-group">
          {busy ? (
            <InlineLoading description="Sending your document" />
          ) : (
            <Button kind="primary" type="submit" renderIcon={ArrowRight}>
              Submit document
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}

