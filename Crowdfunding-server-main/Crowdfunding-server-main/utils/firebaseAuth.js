import jwt from "jsonwebtoken";

const CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts = null;
let certsExpiresAt = 0;

const getFirebaseCerts = async () => {
  if (cachedCerts && Date.now() < certsExpiresAt) {
    return cachedCerts;
  }
  const response = await fetch(CERTS_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch Firebase public keys (${response.status})`);
  }
  const cacheControl = response.headers.get("cache-control") || "";
  const match = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = match ? Number(match[1]) : 3600;
  cachedCerts = await response.json();
  certsExpiresAt = Date.now() + maxAgeSeconds * 1000;
  return cachedCerts;
};

/**
 * Verifies a Firebase Authentication ID token against Google's public X.509 certificates.
 */
export const verifyFirebaseIdToken = async (idToken) => {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    const err = new Error("FIREBASE_PROJECT_ID is not configured on the server");
    err.status = 503;
    throw err;
  }
  if (!idToken || typeof idToken !== "string") {
    const err = new Error("Firebase ID token is required");
    err.status = 401;
    throw err;
  }

  const decodedComplete = jwt.decode(idToken, { complete: true });
  const kid = decodedComplete?.header?.kid;
  if (!kid || decodedComplete?.header?.alg !== "RS256") {
    const err = new Error("Invalid Firebase token header");
    err.status = 401;
    throw err;
  }

  let certs = await getFirebaseCerts();
  if (!certs[kid]) {
    certsExpiresAt = 0;
    certs = await getFirebaseCerts();
  }
  const cert = certs[kid];
  if (!cert) {
    const err = new Error("Unknown Firebase signing key");
    err.status = 401;
    throw err;
  }

  const payload = jwt.verify(idToken, cert, {
    algorithms: ["RS256"],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
  });

  if (!payload?.sub || !payload?.email) {
    const err = new Error("Firebase token missing required user claims");
    err.status = 401;
    throw err;
  }

  return payload;
};
