import { Checkbox, FormGroup, RadioButton, RadioButtonGroup } from '@carbon/react';

export type YesNo = 'YES' | 'NO' | '';

export interface DeclarationValues {
  taxResidency: YesNo;
  ownAccount: YesNo;
  accuracy: boolean;
}

interface Props {
  values: DeclarationValues;
  errors: Record<string, string>;
  onChange: (next: DeclarationValues) => void;
}

/** UK tax residency, own-account and accuracy declarations. */
export function DeclarationsFieldset({ values, errors, onChange }: Props) {
  return (
    <FormGroup legendText="Declarations">
      <div className="r2r-stack">
        <RadioButtonGroup
          legendText="Are you resident in the United Kingdom for tax purposes? (required)"
          name="declaration-tax-residency"
          orientation="vertical"
          valueSelected={values.taxResidency || undefined}
          invalid={Boolean(errors['declaration-tax-residency'])}
          invalidText={errors['declaration-tax-residency']}
          onChange={(v: unknown) => onChange({ ...values, taxResidency: v === 'NO' ? 'NO' : 'YES' })}
        >
          <RadioButton id="tax-yes" labelText="Yes" value="YES" />
          <RadioButton id="tax-no" labelText="No" value="NO" />
        </RadioButtonGroup>
        <RadioButtonGroup
          legendText="Are you opening this account for yourself only? (required)"
          name="declaration-own-account"
          orientation="vertical"
          valueSelected={values.ownAccount || undefined}
          invalid={Boolean(errors['declaration-own-account'])}
          invalidText={errors['declaration-own-account']}
          onChange={(v: unknown) => onChange({ ...values, ownAccount: v === 'NO' ? 'NO' : 'YES' })}
        >
          <RadioButton id="own-yes" labelText="Yes, it is for me" value="YES" />
          <RadioButton id="own-no" labelText="No, it is for someone else" value="NO" />
        </RadioButtonGroup>
        <Checkbox
          id="decl-true"
          labelText="I confirm the information I have given is true and complete (required)"
          checked={values.accuracy}
          invalid={Boolean(errors['declaration-accuracy'])}
          invalidText={errors['declaration-accuracy']}
          onChange={(_e: unknown, { checked }: { checked: boolean }) => onChange({ ...values, accuracy: checked })}
        />
      </div>
    </FormGroup>
  );
}
