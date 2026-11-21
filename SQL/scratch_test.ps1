$body = @{
    FULL_NAME = "subrata roy"
    EMAIL = "roy417996@gmail.com"
    PHONE = "+918918308232"
    PASSWORD = "password123"
} | ConvertTo-Json

try {
    $res = Invoke-RestMethod -Uri "http://localhost:5225/api/v1/auth/register" -Method Post -Body $body -ContentType "application/json"
    Write-Host "Success:" ($res | ConvertTo-Json -Depth 5)
} catch {
    Write-Host "Error Caught:"
    if ($_.ErrorDetails) {
        Write-Host $_.ErrorDetails.Message
    } else {
        $reader = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
        Write-Host $reader.ReadToEnd()
    }
}
