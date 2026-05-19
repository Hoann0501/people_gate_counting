@echo off
title Install PyTorch with CUDA for GPU Support
cd /d "%~dp0..\backend"
echo.
echo ================================================
echo   PyTorch CUDA Installation
echo ================================================
echo.

:: Check CUDA version
echo Checking NVIDIA GPU...
python -c "import torch; print(f'PyTorch: {torch.__version__}'); print(f'CUDA Available: {torch.cuda.is_available()}'); print(f'CUDA Version: {torch.version.cuda if torch.cuda.is_available() else \"N/A\"}'); print(f'GPU: {torch.cuda.get_device_name(0) if torch.cuda.is_available() else \"None\"}')" 2>nul

if errorlevel 1 (
    echo PyTorch not installed or error. Installing...
    echo.
)

echo.
echo ================================================
echo   Installing PyTorch with CUDA 11.8...
echo ================================================
echo.
echo This will uninstall existing PyTorch and install CUDA version.
echo.

set /p CONFIRM="Continue? (Y/N): "
if /i not "%CONFIRM%"=="Y" (
    echo Cancelled.
    pause
    exit /b
)

echo.
echo Uninstalling old PyTorch...
pip uninstall torch torchvision torchaudio -y 2>nul

echo.
echo Installing PyTorch with CUDA 11.8...
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118

echo.
echo Verifying installation...
python -c "import torch; print(f'PyTorch: {torch.__version__}'); print(f'CUDA Available: {torch.cuda.is_available()}'); print(f'GPU: {torch.cuda.get_device_name(0) if torch.cuda.is_available() else \"CPU Only\"}')"

echo.
echo ================================================
echo   Installation complete!
echo ================================================
echo.
echo If CUDA is available: Restart the backend server.
echo If still CPU only: Your GPU may need different CUDA version.
echo.
pause
