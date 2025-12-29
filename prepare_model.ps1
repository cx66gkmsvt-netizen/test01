$modelUrl = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
$destPath = "$PSScriptRoot\js\hand_landmarker.task"
$jsPath = "$PSScriptRoot\js\model_data.js"

# 1. Download Model
Write-Host "Downloading hand_landmarker.task..."
try {
    Invoke-WebRequest -Uri $modelUrl -OutFile $destPath -ErrorAction Stop
    Write-Host "Model downloaded." -ForegroundColor Green
} catch {
    Write-Host "Failed to download model: $_" -ForegroundColor Red
    exit 1
}

# 2. Convert to Base64 JS
Write-Host "Converting to Base64..."
$bytes = [System.IO.File]::ReadAllBytes($destPath)
$b64 = [System.Convert]::ToBase64String($bytes)
$jsContent = "window.handLandmarkerData = `data:application/octet-stream;base64,$b64`;"
[System.IO.File]::WriteAllText($jsPath, $jsContent)

Write-Host "Created model_data.js" -ForegroundColor Green
