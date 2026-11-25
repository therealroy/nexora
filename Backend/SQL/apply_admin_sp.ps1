$sqlPath = 'c:\Users\roy41\OneDrive\Desktop\auto-job-agent\SQL\StoredProcedures\Admin\Admin_Tables_And_Procedures.sql'
$sqlContent = Get-Content -Path $sqlPath -Raw
$batches = $sqlContent -split '(?i)\r?\nGO\r?\n'
$connStr = 'Server=LAPTOP-9URI5TL0\SQLEXPRESS;Database=AutoJobAgentDb;Trusted_Connection=True;TrustServerCertificate=True;'
$conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
$conn.Open()
foreach ($batch in $batches) {
    if ($batch.Trim().Length -gt 0) {
        $cmd = $conn.CreateCommand()
        $cmd.CommandText = $batch
        [void]$cmd.ExecuteNonQuery()
    }
}
$conn.Close()
Write-Host "Admin Stored Procedures Applied Successfully!"
