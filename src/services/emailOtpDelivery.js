import emailjs from '@emailjs/nodejs';

export class OtpDeliveryError extends Error {
  constructor() {
    super('We could not send your verification email. Please try again later.');
    this.status = 502;
  }
}

export async function deliverOtpEmail({ name, email, otp }) {
  const serviceId = process.env.EMAILJS_SERVICE_ID;
  const templateId = process.env.EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY;
  const privateKey = process.env.EMAILJS_PRIVATE_KEY;
  if (![serviceId, templateId, publicKey, privateKey].every(Boolean)) {
    throw new OtpDeliveryError();
  }

  try {
    await emailjs.send(serviceId, templateId, {
      customer_name: name,
      to_email: email,
      otp,
      expiry: '5 minutes'
    }, { publicKey, privateKey });
  } catch (error) {
    const status = Number.isInteger(error?.status) ? error.status : 0;
    const providerText = `${error?.text || ''} ${error?.message || ''}`.toLowerCase();
    const resource = /template[_ ]id/.test(providerText)
      ? 'template'
      : /service[_ ]id/.test(providerText)
        ? 'service'
        : 'unknown';
    const category = status === 403 && /non-browser|server-side|api access/.test(providerText)
      ? 'api-access-disabled'
      : status === 403 && /private key|access token|credential|authoriz/.test(providerText)
        ? 'credentials-rejected'
        : status === 403 && /origin|domain|allowlist/.test(providerText)
          ? 'origin-rejected'
          : status === 400 && /template[_ ]id/.test(providerText)
      ? 'invalid-template-id'
      : status === 400 && /service[_ ]id/.test(providerText)
        ? 'invalid-service-id'
        : status === 400 && /(public key|user[_ ]id)/.test(providerText)
          ? 'invalid-public-key'
          : status === 400 && /non-browser|server-side|api access/.test(providerText)
            ? 'account-api-access'
            : status === 400 && !/^template_[a-z0-9_-]+$/i.test(templateId)
              ? 'template-id-format-check'
              : status === 400
                ? 'emailjs-request-rejected'
                : status === 403
      ? 'account-security-or-credentials'
      : status === 404
        ? 'service-or-template-not-found'
        : status === 422
          ? 'recipient-or-template-configuration'
          : status === 429
            ? 'emailjs-rate-limit'
            : status >= 500
              ? 'emailjs-provider-error'
              : 'sdk-or-network-error';
    console.error('Checkout OTP email delivery failed.', { status, category, resource });
    throw new OtpDeliveryError();
  }
}
