const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

if (!configuredApiUrl) {
  throw new Error(
    'FATAL ERROR: NEXT_PUBLIC_API_URL belum didefinisikan di environment variables.'
  );
}

export const API_URL = configuredApiUrl.replace(/\/+$/, '');
