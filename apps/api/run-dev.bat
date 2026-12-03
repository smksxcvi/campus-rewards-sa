@echo off
set DATABASE_URL=postgres://crsa:crsa@localhost:5432/crsa
set JWT_SIGNING_KEY=dev-only-insecure-key-change-me-please-32chars
set NODE_ENV=development
set PORT=3000
cd /d C:\Users\Victor\CRSA\apps\api
node dist/main.js
