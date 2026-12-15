if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/documind_test";
}

if (!process.env.CORS_ORIGINS) {
  process.env.CORS_ORIGINS = "http://localhost:5173";
}
