// __tests__/utils/auth.test.ts  (backend)
import { Request, Response, NextFunction } from 'express';
import * as admin from 'firebase-admin';
import { requireAuth, requireApiKey } from '../../src/middleware/auth';

// Firebase admin is already mocked globally in setup.ts
jest.mock('../../src/utils/firebaseAdmin', () => ({
  getFirebaseAdmin: jest.fn(() => ({})),
}));

const mockVerifyIdToken = jest.fn();
jest.spyOn(admin, 'auth').mockReturnValue({ verifyIdToken: mockVerifyIdToken } as any);

function makeReq(headers: Record<string, string> = {}): Request {
  return { headers } as unknown as Request;
}
function makeRes(): { status: jest.Mock; json: jest.Mock } {
  const res = { status: jest.fn(), json: jest.fn() };
  res.status.mockReturnValue(res);
  return res;
}
const next = jest.fn() as NextFunction;

describe('requireAuth middleware', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 when Authorization header is missing', async () => {
    const res = makeRes();
    await requireAuth(makeReq() as any, res as any, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when Authorization header does not start with Bearer', async () => {
    const res = makeRes();
    await requireAuth(makeReq({ authorization: 'Basic abc123' }) as any, res as any, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('calls next() and sets uid when token is valid', async () => {
    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'user-123' });
    const req = makeReq({ authorization: 'Bearer valid-token' }) as any;
    const res = makeRes();
    await requireAuth(req, res as any, next);
    expect(next).toHaveBeenCalled();
    expect(req.uid).toBe('user-123');
  });

  it('returns 401 when token is invalid', async () => {
    mockVerifyIdToken.mockRejectedValueOnce(new Error('Token expired'));
    const res = makeRes();
    await requireAuth(
      makeReq({ authorization: 'Bearer bad-token' }) as any,
      res as any,
      next
    );
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('requireApiKey middleware', () => {
  beforeEach(() => {
    process.env.API_SECRET = 'super-secret-key';
    jest.clearAllMocks();
  });

  it('calls next() when x-api-key matches API_SECRET', () => {
    const res = makeRes();
    requireApiKey(
      makeReq({ 'x-api-key': 'super-secret-key' }) as any,
      res as any,
      next
    );
    expect(next).toHaveBeenCalled();
  });

  it('returns 401 when x-api-key is wrong', () => {
    const res = makeRes();
    requireApiKey(makeReq({ 'x-api-key': 'wrong-key' }) as any, res as any, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when x-api-key is missing', () => {
    const res = makeRes();
    requireApiKey(makeReq({}) as any, res as any, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });
});
