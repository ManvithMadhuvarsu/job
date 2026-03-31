// __tests__/services/authService.test.ts
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { setDoc, getDoc } from 'firebase/firestore';
import { authService } from '../../src/services/authService';

const mockCreateUser = createUserWithEmailAndPassword as jest.Mock;
const mockSignIn = signInWithEmailAndPassword as jest.Mock;
const mockSignOut = signOut as jest.Mock;
const mockUpdateProfile = updateProfile as jest.Mock;
const mockSetDoc = setDoc as jest.Mock;
const mockGetDoc = getDoc as jest.Mock;

const mockCredential = {
  user: {
    uid: 'uid-abc',
    email: 'user@test.com',
    displayName: 'Test User',
    getIdToken: jest.fn().mockResolvedValue('token-123'),
  },
};

describe('authService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('register', () => {
    it('creates user, updates profile, saves to Firestore', async () => {
      mockCreateUser.mockResolvedValueOnce(mockCredential);
      mockUpdateProfile.mockResolvedValueOnce(undefined);
      mockSetDoc.mockResolvedValueOnce(undefined);

      const user = await authService.register('user@test.com', 'password123', 'Test User');

      expect(mockCreateUser).toHaveBeenCalledWith(
        expect.anything(), 'user@test.com', 'password123'
      );
      expect(mockUpdateProfile).toHaveBeenCalledWith(
        mockCredential.user, { displayName: 'Test User' }
      );
      expect(mockSetDoc).toHaveBeenCalled();
      expect(user.id).toBe('uid-abc');
      expect(user.email).toBe('user@test.com');
      expect(user.displayName).toBe('Test User');
    });

    it('throws when Firebase createUser fails', async () => {
      mockCreateUser.mockRejectedValueOnce(new Error('Email already in use'));
      await expect(
        authService.register('user@test.com', 'password123', 'Test')
      ).rejects.toThrow('Email already in use');
    });
  });

  describe('login', () => {
    it('returns user from Firestore on successful login', async () => {
      mockSignIn.mockResolvedValueOnce(mockCredential);
      mockGetDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          id: 'uid-abc',
          email: 'user@test.com',
          displayName: 'Test User',
          createdAt: '2024-01-01T00:00:00.000Z',
        }),
      });

      const user = await authService.login('user@test.com', 'password123');
      expect(user.id).toBe('uid-abc');
      expect(user.email).toBe('user@test.com');
    });

    it('falls back to credential data when Firestore doc missing', async () => {
      mockSignIn.mockResolvedValueOnce(mockCredential);
      mockGetDoc.mockResolvedValueOnce({ exists: () => false });

      const user = await authService.login('user@test.com', 'password123');
      expect(user.id).toBe('uid-abc');
      expect(user.email).toBe('user@test.com');
    });

    it('throws on wrong password', async () => {
      mockSignIn.mockRejectedValueOnce(new Error('Wrong password'));
      await expect(authService.login('user@test.com', 'wrong')).rejects.toThrow('Wrong password');
    });
  });

  describe('logout', () => {
    it('calls Firebase signOut', async () => {
      mockSignOut.mockResolvedValueOnce(undefined);
      await authService.logout();
      expect(mockSignOut).toHaveBeenCalledTimes(1);
    });
  });
});
