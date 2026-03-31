// __tests__/screens/LoginScreen.test.tsx
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { LoginScreen } from '../../src/screens/auth/LoginScreen';
import { authService } from '../../src/services/authService';
import { useAuthStore } from '../../src/store/authStore';
import { Alert } from 'react-native';

jest.mock('../../src/services/authService');
const mockAuthService = authService as jest.Mocked<typeof authService>;

jest.spyOn(Alert, 'alert');

const mockSetUser = jest.fn();
const mockSetLoading = jest.fn();

jest.mock('../../src/store/authStore', () => ({
  useAuthStore: jest.fn(),
}));
const mockUseAuthStore = useAuthStore as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuthStore.mockReturnValue({
    setUser: mockSetUser,
    setLoading: mockSetLoading,
    isLoading: false,
  });
});

describe('LoginScreen', () => {
  it('renders all form elements', () => {
    const { getByLabelText, getByText } = render(<LoginScreen />);
    expect(getByLabelText('Email address input')).toBeTruthy();
    expect(getByLabelText('Password input')).toBeTruthy();
    expect(getByText('Sign In')).toBeTruthy();
  });

  it('shows validation error for invalid email', async () => {
    const { getByLabelText, getByText, findByText } = render(<LoginScreen />);
    fireEvent.changeText(getByLabelText('Email address input'), 'not-an-email');
    fireEvent.changeText(getByLabelText('Password input'), 'pass123');
    fireEvent.press(getByText('Sign In'));
    expect(await findByText('Enter a valid email')).toBeTruthy();
  });

  it('shows validation error for short password', async () => {
    const { getByLabelText, getByText, findByText } = render(<LoginScreen />);
    fireEvent.changeText(getByLabelText('Email address input'), 'test@test.com');
    fireEvent.changeText(getByLabelText('Password input'), 'abc');
    fireEvent.press(getByText('Sign In'));
    expect(await findByText('Password must be 6+ characters')).toBeTruthy();
  });

  it('calls authService.login with trimmed lowercase email', async () => {
    mockAuthService.login.mockResolvedValueOnce({
      id: 'uid', email: 'test@test.com', displayName: 'Test', createdAt: '',
    });
    const { getByLabelText, getByText } = render(<LoginScreen />);
    fireEvent.changeText(getByLabelText('Email address input'), '  Test@Test.COM  ');
    fireEvent.changeText(getByLabelText('Password input'), 'password123');
    fireEvent.press(getByText('Sign In'));

    await waitFor(() => {
      expect(mockAuthService.login).toHaveBeenCalledWith('test@test.com', 'password123');
    });
  });

  it('calls setUser on successful login', async () => {
    const mockUser = { id: 'uid', email: 'test@test.com', displayName: 'Test', createdAt: '' };
    mockAuthService.login.mockResolvedValueOnce(mockUser);
    const { getByLabelText, getByText } = render(<LoginScreen />);
    fireEvent.changeText(getByLabelText('Email address input'), 'test@test.com');
    fireEvent.changeText(getByLabelText('Password input'), 'password123');
    fireEvent.press(getByText('Sign In'));

    await waitFor(() => {
      expect(mockSetUser).toHaveBeenCalledWith(mockUser);
    });
  });

  it('shows alert on login failure', async () => {
    mockAuthService.login.mockRejectedValueOnce(new Error('Wrong password'));
    const { getByLabelText, getByText } = render(<LoginScreen />);
    fireEvent.changeText(getByLabelText('Email address input'), 'test@test.com');
    fireEvent.changeText(getByLabelText('Password input'), 'wrongpass');
    fireEvent.press(getByText('Sign In'));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Login Failed', 'Wrong password');
    });
  });

  it('toggles password visibility', () => {
    const { getByLabelText } = render(<LoginScreen />);
    const passwordInput = getByLabelText('Password input');
    expect(passwordInput.props.secureTextEntry).toBe(true);
    fireEvent.press(getByLabelText('Show password'));
    expect(getByLabelText('Hide password')).toBeTruthy();
  });

  it('shows loading indicator while logging in', async () => {
    mockUseAuthStore.mockReturnValue({
      setUser: mockSetUser,
      setLoading: mockSetLoading,
      isLoading: true,
    });
    const { getByRole } = render(<LoginScreen />);
    // Button in loading state should be disabled
    const btn = getByRole('button', { name: 'Sign In' });
    expect(btn.props.accessibilityState?.busy).toBe(true);
  });

  it('go back button navigates back', () => {
    const mockGoBack = jest.fn();
    const { useNavigation } = require('@react-navigation/native');
    useNavigation.mockReturnValue({ navigate: jest.fn(), goBack: mockGoBack });
    const { getByLabelText } = render(<LoginScreen />);
    fireEvent.press(getByLabelText('Go back'));
    expect(mockGoBack).toHaveBeenCalled();
  });
});
