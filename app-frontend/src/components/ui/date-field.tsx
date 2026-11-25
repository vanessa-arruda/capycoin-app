import { TextField } from './text-field';

type Props = {
  label: string;
  // A calendar day, YYYY-MM-DD, or '' for none.
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
  error?: string | null;
};

/** A calendar day. Phones get a native date picker in step 5; for now it is typed. */
export function DateField({ label, value, onChange, optional, error }: Props) {
  return (
    <TextField
      label={label}
      optional={optional}
      value={value}
      onChangeText={onChange}
      placeholder="YYYY-MM-DD"
      inputMode="numeric"
      maxLength={10}
      error={error}
    />
  );
}
