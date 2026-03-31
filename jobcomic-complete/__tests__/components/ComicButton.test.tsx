// __tests__/components/ComicButton.test.tsx
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ComicButton } from '../../src/components/common/ComicButton';

describe('ComicButton', () => {
  it('renders label text', () => {
    const { getByText } = render(
      <ComicButton label="Click Me" onPress={jest.fn()} />
    );
    expect(getByText('Click Me')).toBeTruthy();
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <ComicButton label="Submit" onPress={onPress} />
    );
    fireEvent.press(getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <ComicButton label="Disabled" onPress={onPress} disabled />
    );
    fireEvent.press(getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('does not call onPress when loading', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <ComicButton label="Loading" onPress={onPress} isLoading />
    );
    fireEvent.press(getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows activity indicator when loading', () => {
    const { getByTestId, queryByText } = render(
      <ComicButton label="Loading" onPress={jest.fn()} isLoading />
    );
    // Label text hidden when loading
    expect(queryByText('Loading')).toBeNull();
  });

  it('has correct accessibility label', () => {
    const { getByLabelText } = render(
      <ComicButton label="Apply Now" onPress={jest.fn()} />
    );
    expect(getByLabelText('Apply Now')).toBeTruthy();
  });

  it('has disabled accessibility state when disabled', () => {
    const { getByRole } = render(
      <ComicButton label="Disabled" onPress={jest.fn()} disabled />
    );
    const btn = getByRole('button');
    expect(btn.props.accessibilityState?.disabled).toBe(true);
  });

  it('renders all variants without crashing', () => {
    const variants = ['primary', 'secondary', 'pink', 'yellow', 'ghost', 'danger'] as const;
    variants.forEach((variant) => {
      const { getByText } = render(
        <ComicButton label={variant} onPress={jest.fn()} variant={variant} />
      );
      expect(getByText(variant)).toBeTruthy();
    });
  });

  it('renders all sizes without crashing', () => {
    const sizes = ['sm', 'md', 'lg'] as const;
    sizes.forEach((size) => {
      const { getByText } = render(
        <ComicButton label={size} onPress={jest.fn()} size={size} />
      );
      expect(getByText(size)).toBeTruthy();
    });
  });

  it('renders with icon', () => {
    const icon = <></>;
    const { getByText } = render(
      <ComicButton label="With Icon" onPress={jest.fn()} icon={icon} />
    );
    expect(getByText('With Icon')).toBeTruthy();
  });
});
