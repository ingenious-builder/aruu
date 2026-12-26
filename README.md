# ARUU OTA

Обновления приложения ARUU (React Native) по протоколу Expo Updates: `<платформа>/<runtimeVersion>/manifest.json`, `bundles/`, `assets/`.
Ветку целиком перезаписывает `scripts/ota_publish.mjs` из репозитория приложения — руками не править.
Манифест телефону отдаёт Supabase Edge Function `aruu-ota`.
