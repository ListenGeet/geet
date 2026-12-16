export async function register() {
  if (!process.env.MEDIA_SIGNING_SECRET) {
    throw new Error('MEDIA_SIGNING_SECRET is required before the API server can start.');
  }
}
