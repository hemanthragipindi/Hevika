$ErrorActionPreference = "Stop"
$BaseUrl = "http://127.0.0.1:8000/api/v1"

# 1. Register a user
$email = "test_" + (Get-Date).Ticks + "@example.com"
$pwd = "Password123!"
$regRes = Invoke-RestMethod -Uri "$BaseUrl/auth/register" -Method Post -ContentType "application/json" -Body "{`"email`":`"$email`", `"password`":`"$pwd`", `"first_name`": `"Test`", `"last_name`": `"User`"}"

# 2. Login to get token
$loginRes = Invoke-RestMethod -Uri "$BaseUrl/auth/login" -Method Post -ContentType "application/json" -Body "{`"email`":`"$email`", `"password`":`"$pwd`"}"
$token = $loginRes.access_token

$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

# Add some money so withdraw doesn't fail on balance
$addMoneyBody = "{`"amount`": 1000, `"currency`": `"INR`"}"
$addRes = Invoke-RestMethod -Uri "$BaseUrl/payments/add-money" -Method Post -Headers $headers -Body $addMoneyBody
$intentId = $addRes.id

$verifyBody = "{`"provider_payment_id`": `"mock_pay_123`"}"
Invoke-RestMethod -Uri "$BaseUrl/payments/$intentId/verify" -Method Post -Headers $headers -Body $verifyBody | Out-Null

Write-Host "--- Testing Withdrawal (Test Flows ENABLED) ---"
$withdrawBody = "{`"amount`": 100, `"currency`": `"INR`", `"bank_account_id`": `"mock_bank_account`"}"
try {
    $res1 = Invoke-RestMethod -Uri "$BaseUrl/payments/withdraw" -Method Post -Headers $headers -Body $withdrawBody
    Write-Host "Withdraw (mock) SUCCESS: $($res1.id)"
} catch {
    Write-Host "Withdraw (mock) FAILED: $($_.Exception.Message)"
}

Write-Host "--- Updating .env to DISABLE Test Flows ---"
$envPath = "a:\fintech\backend\.env"
$originalEnv = Get-Content $envPath -Raw

try {
    $envContent = $originalEnv -replace "ENABLE_TEST_PAYMENT_FLOWS=true", "ENABLE_TEST_PAYMENT_FLOWS=false"
    Set-Content -Path $envPath -Value $envContent -NoNewline

    # Force a reload by touching a Python file that uvicorn watches
    $touchPath = "a:\fintech\backend\app\main.py"
    Set-ItemProperty $touchPath -Name LastWriteTime -Value (Get-Date)

    Write-Host "Waiting 3 seconds for uvicorn to reload..."
    Start-Sleep -Seconds 3

    Write-Host "--- Testing Withdrawal (Test Flows DISABLED) ---"
    try {
        $res2 = Invoke-RestMethod -Uri "$BaseUrl/payments/withdraw" -Method Post -Headers $headers -Body $withdrawBody
        Write-Host "Withdraw (mock) SUCCESS: $($res2.id)"
    } catch {
        Write-Host "Withdraw (mock) EXPECTED FAIL: $($_.Exception.Message)"
        if ($_.Exception.Response) {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            Write-Host "Response Body: $responseBody"
        }
    }

    Write-Host "--- Testing Real Withdrawal Initiation ---"
    $withdrawRealBody = "{`"amount`": 100, `"currency`": `"INR`", `"bank_account_id`": `"real_bank_123`"}"
    try {
        $res3 = Invoke-RestMethod -Uri "$BaseUrl/payments/withdraw" -Method Post -Headers $headers -Body $withdrawRealBody
        Write-Host "Withdraw (real) SUCCESS: $($res3.id)"
    } catch {
        Write-Host "Withdraw (real) FAILED: $($_.Exception.Message)"
    }

    Write-Host "--- Testing Mock Disbursement ---"
    try {
        $res4 = Invoke-RestMethod -Uri "$BaseUrl/disbursements/offer/12345678-1234-1234-1234-123456789012/disburse" -Method Post -Headers $headers -Body "{}"
        Write-Host "Disburse SUCCESS: $($res4.id)"
    } catch {
        Write-Host "Disburse EXPECTED FAIL: $($_.Exception.Message)"
        if ($_.Exception.Response) {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            Write-Host "Response Body: $responseBody"
        }
    }
} finally {
    Write-Host "--- RESTORING .env TO ORIGINAL STATE ---"
    Set-Content -Path $envPath -Value $originalEnv -NoNewline
    Set-ItemProperty $touchPath -Name LastWriteTime -Value (Get-Date)
    Write-Host "Waiting 2 seconds for final reload..."
    Start-Sleep -Seconds 2
}
