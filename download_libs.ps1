$baseUrl = "https://cdn.jsdelivr.net/npm/three@0.147.0"
$destDir = "$PSScriptRoot\js"

# Create js directory if it doesn't exist
if (!(Test-Path $destDir)) {
    New-Item -ItemType Directory -Force -Path $destDir | Out-Null
}

$files = @(
    "/build/three.min.js",
    "/examples/js/controls/OrbitControls.js",
    "/examples/js/environments/RoomEnvironment.js",
    "/examples/js/shaders/CopyShader.js",
    "/examples/js/shaders/LuminosityHighPassShader.js",
    "/examples/js/postprocessing/EffectComposer.js",
    "/examples/js/postprocessing/RenderPass.js",
    "/examples/js/postprocessing/ShaderPass.js",
    "/examples/js/postprocessing/UnrealBloomPass.js"
)

# Download Three.js files
foreach ($file in $files) {
    $url = $baseUrl + $file
    $fileName = [System.IO.Path]::GetFileName($file)
    $outputPath = Join-Path $destDir $fileName
    
    Write-Host "Downloading $fileName..."
    try {
        Invoke-WebRequest -Uri $url -OutFile $outputPath -ErrorAction Stop
        Write-Host "Success: $fileName" -ForegroundColor Green
    } catch {
        Write-Host "Failed to download $fileName : $_" -ForegroundColor Red
    }
}

# Download MediaPipe Vision Bundle
$mpUrl = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/vision_bundle.js"
$mpDest = Join-Path $destDir "vision_bundle.js"
Write-Host "Downloading vision_bundle.js..."
try {
    Invoke-WebRequest -Uri $mpUrl -OutFile $mpDest -ErrorAction Stop
    Write-Host "Success: vision_bundle.js" -ForegroundColor Green
} catch {
    Write-Host "Failed to download vision_bundle.js : $_" -ForegroundColor Red
}

Write-Host "Download complete."
