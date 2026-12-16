-- The app is now called VoiceUp. Only replaces the default name, not one an admin chose.
UPDATE system_settings SET value = 'VoiceUp' WHERE key = 'company_name' AND value = 'WeCare';
