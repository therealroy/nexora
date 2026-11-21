Write-Host "Testing Admin Dashboard (Anonymous)..."
$adminDash = Invoke-RestMethod -Uri "http://localhost:5225/api/v1/admin/Dashboard" -Method Get
$adminDash | ConvertTo-Json -Depth 5

Write-Host "`nTesting User Dashboard Summary (Anonymous)..."
$userDash = Invoke-RestMethod -Uri "http://localhost:5225/api/v1/dashboard/summary" -Method Get
$userDash | ConvertTo-Json -Depth 5

Write-Host "`nTesting Admin Settings (Anonymous)..."
$settings = Invoke-RestMethod -Uri "http://localhost:5225/api/v1/admin/Settings" -Method Get
$settings | ConvertTo-Json -Depth 5
