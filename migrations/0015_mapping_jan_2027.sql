-- Area manager and regional ops manager changes for 24 stores, from Ops_Stores_Structure_Jan2027.xlsx (January 2027).

UPDATE stores SET area_manager = 'Irfan Shaik', regional_manager = 'Irfan Shaik', updated_at = datetime('now')
  WHERE code IN ('B21', 'B61', 'B102', 'B103', 'B104', 'B125');

UPDATE stores SET area_manager = 'Abdulaziz Alsubaie', regional_manager = 'Fahad Alotebe', updated_at = datetime('now')
  WHERE code IN ('B44', 'B59', 'B83', 'B90');

UPDATE stores SET area_manager = 'Mohamed Daraghmaeh', regional_manager = 'Mohamed Mehrez', updated_at = datetime('now')
  WHERE code IN ('B53', 'B76', 'B119');

UPDATE stores SET area_manager = 'Khalid Anwar', regional_manager = 'Mahmoud Samy', updated_at = datetime('now')
  WHERE code IN ('B66');

UPDATE stores SET area_manager = 'Abdullah Alshehri', regional_manager = 'Mohamed Mehrez', updated_at = datetime('now')
  WHERE code IN ('B67', 'B70', 'B74', 'B84', 'B89', 'B93', 'B95', 'B96', 'B111', 'B115');

-- Undo (the values before this change):
-- UPDATE stores SET area_manager = 'Khalid Anwar', regional_manager = 'Mahmoud Samy', updated_at = datetime('now')
--   WHERE code IN ('B21', 'B61');
-- UPDATE stores SET area_manager = 'Jay Parkash', regional_manager = 'Fahad Alotebe', updated_at = datetime('now')
--   WHERE code IN ('B102', 'B103', 'B104', 'B44');
-- UPDATE stores SET area_manager = 'Said Alshehri', regional_manager = 'Mahmoud Samy', updated_at = datetime('now')
--   WHERE code IN ('B125', 'B66');
-- UPDATE stores SET area_manager = 'Dibakar Das', regional_manager = 'Fahad Alotebe', updated_at = datetime('now')
--   WHERE code IN ('B59', 'B90');
-- UPDATE stores SET area_manager = 'Fahad Alotebe', regional_manager = 'Fahad Alotebe', updated_at = datetime('now')
--   WHERE code IN ('B83');
-- UPDATE stores SET area_manager = 'Abdulaziz Alsubaie', regional_manager = 'Mohamed Mehrez', updated_at = datetime('now')
--   WHERE code IN ('B53', 'B76', 'B119');
-- UPDATE stores SET area_manager = 'Abdullah Alshehri', regional_manager = 'Irfan Shaik', updated_at = datetime('now')
--   WHERE code IN ('B67', 'B70', 'B74', 'B84', 'B89', 'B93', 'B95', 'B96', 'B111', 'B115');
