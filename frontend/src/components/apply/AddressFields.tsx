import { SelectItem, Select, TextInput } from '@carbon/react';

export interface AddressValues {
  line1: string;
  line2: string;
  city: string;
  postcode: string;
  countryCode: string;
  fromDate: string;
  toDate: string;
}

export const EMPTY_ADDRESS: AddressValues = {
  line1: '',
  line2: '',
  city: '',
  postcode: '',
  countryCode: 'GB',
  fromDate: '',
  toDate: '',
};

interface Props {
  /** Prefix for ids and error keys, e.g. `addresses[0]`. */
  name: string;
  variant: 'current' | 'previous';
  values: AddressValues;
  errors: Record<string, string>;
  onChange: (next: AddressValues) => void;
}

/** One address block. The current address has line 2 and "Living here since"; previous ones have From / To. */
export function AddressFields({ name, variant, values, errors, onChange }: Props) {
  const current = variant === 'current';
  const id = (field: string) => `${name.replace(/[[\]]/g, '-')}-${field}`;
  const set = (field: keyof AddressValues) => (value: string) => onChange({ ...values, [field]: value });
  const err = (field: string) => errors[`${name}.${field}`];
  const text = (field: keyof AddressValues, label: string, opts: { helper?: string; auto?: string } = {}) => (
    <TextInput
      id={id(field)}
      labelText={label}
      helperText={opts.helper}
      autoComplete={opts.auto ?? 'off'}
      value={values[field]}
      invalid={Boolean(err(field))}
      invalidText={err(field)}
      onChange={(e) => set(field)(e.target.value)}
    />
  );
  return (
    <div className="r2r-form-grid">
      {text('line1', `Address line 1 (required)`, { auto: current ? 'address-line1' : 'off' })}
      {current && text('line2', 'Address line 2', { auto: 'address-line2' })}
      {text('city', 'Town or city (required)', { auto: current ? 'address-level2' : 'off' })}
      {text('postcode', 'Postcode (required)', { auto: current ? 'postal-code' : 'off' })}
      <Select
        id={id('countryCode')}
        labelText="Country (required)"
        value={values.countryCode}
        invalid={Boolean(err('countryCode'))}
        invalidText={err('countryCode')}
        onChange={(e) => set('countryCode')(e.target.value)}
      >
        <SelectItem value="GB" text="United Kingdom" />
        <SelectItem value="IE" text="Ireland" />
      </Select>
      {text('fromDate', current ? 'Living here since (required)' : 'From (required)', { helper: 'Format dd/mm/yyyy' })}
      {!current && text('toDate', 'To (required)', { helper: 'Format dd/mm/yyyy' })}
    </div>
  );
}
