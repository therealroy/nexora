$body = @{
    EMAIL = "admin@example.com"
    PASSWORD = "Admin@123456"
} | ConvertTo-Json

Write-Host "Sending Admin Login Request..."
$loginRes = Invoke-RestMethod -Uri "http://localhost:5225/api/v1/admin/Login" -Method Post -Body $body -ContentType "application/json"
Write-Host "Login Result:"
$loginRes | ConvertTo-Json -Depth 5

$token = $loginRes.data.TOKEN
Write-Host "Token received: $token"

$headers = @{
    Authorization = "Bearer $token"
}

Write-Host "`nTesting Admin Dashboard Endpoint..."
$dashRes = Invoke-RestMethod -Uri "http://localhost:5225/api/v1/admin/Dashboard" -Method Get -Headers $headers
$dashRes | ConvertTo-Json -Depth 5

Write-Host "`nTesting Admin Users Endpoint..."
$usersRes = Invoke-RestMethod -Uri "http://localhost:5225/api/v1/admin/Users" -Method Get -Headers $headers
$usersRes | ConvertTo-Json -Depth 5

Write-Host "`nTesting Admin System Settings Endpoint..."
$settingsRes = Invoke-RestMethod -Uri "http://localhost:5225/api/v1/admin/Settings" -Method Get -Headers $headers
$settingsRes | ConvertTo-Json -Depth 5
