import { createVerify } from 'node:crypto';

let cachedCertificates;
let certificatesExpireAt = 0;

function decodePart(value) {
  return JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
}

async function getCertificates() {
  if (cachedCertificates && certificatesExpireAt > Date.now()) return cachedCertificates;
  const response = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
  if (!response.ok) throw new Error('Firebase token certificate lookup failed.');
  cachedCertificates = await response.json();
  const maxAge = Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1] || 300);
  certificatesExpireAt = Date.now() + maxAge * 1000;
  return cachedCertificates;
}

export async function requireAdmin(request, response, next) {
  try {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const allowlist = (process.env.ADMIN_EMAILS || '').split(',').map(email => email.trim().toLowerCase()).filter(Boolean);
    if (!projectId || !allowlist.length) {
      console.error('Admin authentication config missing:', { projectIdPresent: Boolean(projectId), adminEmailCount: allowlist.length });
      return response.status(503).json({ error: 'Admin authentication is not configured.' });
    }
    const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return response.status(401).json({ error: 'Sign in to continue.' });
    const [encodedHeader, encodedPayload, signature] = token.split('.');
    if (!encodedHeader || !encodedPayload || !signature) return response.status(401).json({ error: 'Invalid authentication token.' });
    const header = decodePart(encodedHeader);
    const payload = decodePart(encodedPayload);
    if (header.alg !== 'RS256' || !header.kid || payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}` || !payload.sub || payload.exp * 1000 <= Date.now() || payload.iat * 1000 > Date.now() + 60_000) {
      return response.status(401).json({ error: 'Authentication token is invalid or expired.' });
    }
    const certificates = await getCertificates();
    const verifier = createVerify('RSA-SHA256');
    verifier.update(`${encodedHeader}.${encodedPayload}`);
    verifier.end();
    if (!certificates[header.kid] || !verifier.verify(certificates[header.kid], Buffer.from(signature, 'base64url'))) return response.status(401).json({ error: 'Authentication token signature is invalid.' });
    const email = String(payload.email || '').toLowerCase();
    if (!allowlist.includes(email)) return response.status(403).json({ error: 'This account does not have admin access.' });
    request.admin = { id: payload.user_id || payload.sub, email, name: payload.name || email };
    next();
  } catch (error) {
    next(error);
  }
}
