import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../button';

describe('Button', () => {
  it('calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Send me a code" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Send me a code' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Log in" disabled onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeDisabled();
  });
});
